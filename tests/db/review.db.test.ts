import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewFields } from "@/domain/review";
import { db, expectDbError, makeProduct, resetData } from "./helpers";

// Real PostgreSQL. Only the rate limiter is replaced (so a test can refuse a write); everything else is real.
let limiterAllows = true;
const hits: { policy: string; subject: string }[] = [];
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async (policy: { name: string }, subject: string) => {
      hits.push({ policy: policy.name, subject });
      return { allowed: limiterAllows, retryAfterSec: 60, unavailable: false };
    },
  }),
}));

const svc = await import("@/server/services/review.service");

type U = { id: string; emailVerified: boolean };
let n = 0;
async function makeUser(opts: { firstName?: string; lastName?: string; verified?: boolean } = {}) {
  n += 1;
  const now = new Date();
  const user = await db().user.create({
    data: {
      name: "Mona Hassan",
      email: `u${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: opts.verified ?? true,
      firstName: opts.firstName ?? "Mona",
      lastName: opts.lastName ?? "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: now,
      termsVersion: "test",
      privacyAcceptedAt: now,
      privacyVersion: "test",
      createdAt: now,
      updatedAt: now,
    },
  });
  return { id: user.id, emailVerified: user.emailVerified };
}

const fields = (rating: number, body = "Runs cool and quiet under load."): ReviewFields => ({
  rating,
  title: null,
  body,
});

/** A minimal order for `userId` holding `productId` as a line (and optionally as a component of it). */
async function makeOrder(
  userId: string,
  productId: string,
  status: string,
  via: "line" | "component" = "line",
) {
  await db().$executeRawUnsafe(
    `WITH o AS (
       INSERT INTO "customer_order" ("id","userId","customerName","customerEmail","customerPhone","locale","paymentMethod","status",
         "shipName","shipPhone","shipGovernorate","shipCity","shipArea","shipStreet","shipBuilding","shippingZoneCode",
         "shippingBaseFee","shippingFee","shippingWaived","etaMinDays","etaMaxDays","subtotal","promoDiscount","total","vatTotal",
         "termsVersion","termsAcceptedAt","placedAt","createdAt","updatedAt","cancelledAt")
       VALUES (gen_random_uuid(), '${userId}', 'B','b@example.test','+201012345678','en','COD','${status}',
         'B','+201012345678','cairo','c','a','s','1','zone',0,0,false,1,2,100,0,100,0,'test',
         now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC',
         ${status === "CANCELLED" ? "now() AT TIME ZONE 'UTC'" : "NULL"}) RETURNING "id"
     ), i AS (
       INSERT INTO "order_item" ("id","orderId","productId","type","sku","titleEn","titleAr","quantity","unitPrice","lineSubtotal",
         "promoShare","lineTotal","vatAmount","warrantyMonths","sortOrder")
       SELECT gen_random_uuid(), o."id", ${via === "line" ? `'${productId}'::uuid` : "NULL"}, 'PHYSICAL','S','T','ت',1,100,100,0,100,0,0,0 FROM o RETURNING "id"
     )
     INSERT INTO "order_item_component" ("id","orderItemId","productId","sku","titleEn","titleAr","quantity","allocatedSubtotal",
       "promoShare","allocatedTotal","vatAmount","warrantyMonths","sortOrder")
     SELECT gen_random_uuid(), i."id", ${via === "component" ? `'${productId}'::uuid` : "NULL"}, 'S','T','ت',1,100,0,100,0,0,0 FROM i`,
  );
}

/** As a customer: the product is delivered to them first, then they write. */
async function save(u: U, productId: string, ...rest: [ReviewFields, { now?: () => Date }?]) {
  if (!(await svc.mayReview(productId, u.id))) await makeOrder(u.id, productId, "DELIVERED");
  return svc.saveReview(u, productId, ...rest);
}

const page = (
  productId: string,
  sort: "helpful" | "newest" | "highest" | "lowest" = "newest",
  p = 1,
) => svc.getReviewsPage({ productId, sort, page: p });

const counters = async (productId: string) => {
  const p = await db().product.findUniqueOrThrow({
    where: { id: productId },
    select: { reviewCount: true, ratingSum: true },
  });
  return [p.reviewCount, p.ratingSum];
};

beforeEach(async () => {
  await resetData();
  limiterAllows = true;
  hits.length = 0;
});

describe("saving a review", () => {
  it("creates one, then edits the same row (one review per person per product)", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    const first = await save(u, p.id, {
      rating: 4,
      title: "Good",
      body: "Works well so far.",
    });
    expect(first.created).toBe(true);
    const second = await save(u, p.id, {
      rating: 2,
      title: "Changed",
      body: "Died after a week, sadly.",
    });
    expect(second).toMatchObject({ created: false, id: first.id });
    expect(await db().review.count({ where: { productId: p.id } })).toBe(1);
    const row = await db().review.findUniqueOrThrow({ where: { id: first.id } });
    expect(row).toMatchObject({ rating: 2, title: "Changed" });
    expect(row.editedAt).not.toBeNull();
    expect(await counters(p.id)).toEqual([1, 2]);
  });

  it("stores the language of the text", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    await save(u, p.id, fields(5, "كارت ممتاز وهادي جدا"));
    expect((await db().review.findFirstOrThrow()).language).toBe("ar");
  });

  it("refuses a signed-out visitor and an unverified email, and writes nothing", async () => {
    const p = await makeProduct();
    await expect(svc.saveReview(null, p.id, fields(5))).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    const unverified = await makeUser({ verified: false });
    await expect(svc.saveReview(unverified, p.id, fields(5))).rejects.toMatchObject({
      code: "FORBIDDEN",
      details: { issue: "email_unverified" },
    });
    expect(await db().review.count()).toBe(0);
  });

  it("refuses a draft, archived, deleted or unknown product", async () => {
    const u = await makeUser();
    for (const o of [
      { status: "DRAFT" as const },
      { status: "ARCHIVED" as const },
      { deletedAt: new Date() },
    ]) {
      const p = await makeProduct(o);
      await expect(svc.saveReview(u, p.id, fields(5))).rejects.toMatchObject({ code: "NOT_FOUND" });
    }
    await expect(svc.saveReview(u, randomUUID(), fields(5))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("counts against the per-account budget before any work, and a refusal writes nothing", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    limiterAllows = false;
    await expect(svc.saveReview(u, p.id, fields(5))).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(hits).toEqual([{ policy: "review.write.user", subject: u.id }]);
    expect(await db().review.count()).toBe(0);
  });

  it("two simultaneous first saves end as one review", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    await makeOrder(u.id, p.id, "DELIVERED");
    const results = await Promise.allSettled([
      svc.saveReview(u, p.id, fields(5, "First tab text here.")),
      svc.saveReview(u, p.id, fields(3, "Second tab text here.")),
    ]);
    expect(results.every((r) => r.status === "fulfilled")).toBe(true);
    expect(await db().review.count()).toBe(1);
    const [count, sum] = await counters(p.id);
    expect(count).toBe(1);
    expect([3, 5]).toContain(sum);
  });
});

describe("product counters (trigger)", () => {
  it("follow create, edit, hide, unhide and delete, and always equal a recount", async () => {
    const p = await makeProduct();
    const users = await Promise.all([1, 2, 3, 4].map(() => makeUser()));
    const ids: string[] = [];
    for (const [i, u] of users.entries()) ids.push((await save(u, p.id, fields(i + 2))).id);
    expect(await counters(p.id)).toEqual([4, 14]);
    await db().review.update({
      where: { id: ids[0]! },
      data: { status: "HIDDEN", moderatedAt: new Date() },
    });
    expect(await counters(p.id)).toEqual([3, 12]);
    await db().review.update({ where: { id: ids[0]! }, data: { status: "PUBLISHED" } });
    expect(await counters(p.id)).toEqual([4, 14]);
    await svc.deleteOwnReview(users[3]!, ids[3]!);
    expect(await counters(p.id)).toEqual([3, 9]);
    const [recount] = await db().$queryRaw<{ c: number; t: number }[]>`
      SELECT count(*)::int c, coalesce(sum(rating),0)::int t FROM review WHERE "productId" = ${p.id}::uuid AND status = 'PUBLISHED'`;
    expect(await counters(p.id)).toEqual([recount!.c, recount!.t]);
  });

  it("drop to zero when the last review goes, and when its author's account is deleted", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    await save(u, p.id, fields(5));
    await db().user.delete({ where: { id: u.id } });
    expect(await db().review.count()).toBe(0);
    expect(await counters(p.id)).toEqual([0, 0]);
  });

  it("are not touched by another product's reviews", async () => {
    const [u, a, b] = [await makeUser(), await makeProduct(), await makeProduct()];
    await save(u, a.id, fields(5));
    expect(await counters(b.id)).toEqual([0, 0]);
  });
});

describe("database rules", () => {
  const insert = (data: Record<string, unknown>) =>
    db().review.create({
      data: {
        rating: 5,
        body: "A long enough body.",
        language: "en",
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      } as never,
    });

  it("refuses a bad rating, short or long body, long title, unknown language and a hidden review without a date", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    const base = { userId: u.id, productId: p.id };
    await expectDbError(insert({ ...base, rating: 6 }), /review_rating_chk/);
    await expectDbError(insert({ ...base, rating: 0 }), /review_rating_chk/);
    await expectDbError(insert({ ...base, body: "short" }), /review_body_chk/);
    await expectDbError(insert({ ...base, body: "x".repeat(2001) }), /review_body_chk/);
    await expectDbError(insert({ ...base, title: "t".repeat(101) }), /review_title_chk/);
    await expectDbError(insert({ ...base, language: "fr" }), /review_language_chk/);
    await expectDbError(insert({ ...base, status: "HIDDEN" }), /review_moderated_chk/);
  });

  it("refuses a second review by the same person and a review that moves", async () => {
    const [u, v, p, q] = [
      await makeUser(),
      await makeUser(),
      await makeProduct(),
      await makeProduct(),
    ];
    const r = await insert({ userId: u.id, productId: p.id });
    await expectDbError(
      insert({ userId: u.id, productId: p.id }),
      /Unique constraint|review_productId_userId_key/,
    );
    await expectDbError(
      db().review.update({ where: { id: r.id }, data: { productId: q.id } }),
      /cannot change its product or its author/,
    );
    await expectDbError(
      db().review.update({ where: { id: r.id }, data: { userId: v.id } }),
      /cannot change its product or its author/,
    );
  });

  it("refuses a vote on one's own review even when the service is bypassed", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    const r = await insert({ userId: u.id, productId: p.id });
    await expectDbError(
      db().reviewVote.create({ data: { reviewId: r.id, userId: u.id, createdAt: new Date() } }),
      /own review/,
    );
  });

  it("refuses counters that do not add up", async () => {
    const p = await makeProduct();
    await expectDbError(
      db().product.update({ where: { id: p.id }, data: { reviewCount: 1, ratingSum: 6 } }),
      /product_rating_chk/,
    );
    await expectDbError(
      db().product.update({ where: { id: p.id }, data: { reviewCount: 1, ratingSum: 0 } }),
      /product_rating_chk/,
    );
  });
});

describe("the list", () => {
  it("shows only published reviews, the author as first name and initial, newest first", async () => {
    const p = await makeProduct();
    const a = await makeUser({ firstName: "Mona", lastName: "Hassan" });
    const b = await makeUser({ firstName: "Omar", lastName: "Said" });
    const ra = await save(a, p.id, fields(5, "Review by Mona, long enough."), {
      now: () => new Date("2026-12-01T10:00:00Z"),
    });
    await save(b, p.id, fields(1, "Review by Omar, long enough."), {
      now: () => new Date("2026-12-02T10:00:00Z"),
    });
    const res = await page(p.id);
    expect(res.reviews.map((r) => r.reviewer)).toEqual(["Omar S.", "Mona H."]);
    expect(res.total).toBe(2);
    await db().review.update({
      where: { id: ra.id },
      data: { status: "HIDDEN", moderatedAt: new Date() },
    });
    const after = await page(p.id);
    expect(after.reviews.map((r) => r.reviewer)).toEqual(["Omar S."]);
    expect(after.total).toBe(1);
    expect(JSON.stringify(after)).not.toMatch(/@example\.test|Hassan|Said/);
  });

  it("sorts by helpful, highest and lowest with stable ties", async () => {
    const p = await makeProduct();
    const authors = await Promise.all([1, 2, 3].map(() => makeUser()));
    const voters = await Promise.all([1, 2, 3].map(() => makeUser()));
    const [r1, r2, r3] = [
      await save(authors[0]!, p.id, fields(3, "Three star review text."), {
        now: () => new Date("2026-12-01T00:00:00Z"),
      }),
      await save(authors[1]!, p.id, fields(5, "Five star review text."), {
        now: () => new Date("2026-12-02T00:00:00Z"),
      }),
      await save(authors[2]!, p.id, fields(1, "One star review text."), {
        now: () => new Date("2026-12-03T00:00:00Z"),
      }),
    ];
    for (const v of voters.slice(0, 2)) await svc.setHelpful(v, r1.id, true);
    await svc.setHelpful(voters[2]!, r3.id, true);
    const order = async (s: "helpful" | "highest" | "lowest" | "newest") =>
      (await page(p.id, s)).reviews.map((r) => r.id);
    expect(await order("helpful")).toEqual([r1.id, r3.id, r2.id]);
    expect(await order("highest")).toEqual([r2.id, r1.id, r3.id]);
    expect(await order("lowest")).toEqual([r3.id, r1.id, r2.id]);
    expect(await order("newest")).toEqual([r3.id, r2.id, r1.id]);
  });

  it("pages ten at a time and reports the distribution", async () => {
    const p = await makeProduct();
    for (let i = 0; i < 12; i++) await save(await makeUser(), p.id, fields((i % 5) + 1));
    const first = await page(p.id, "newest", 1);
    const second = await page(p.id, "newest", 2);
    expect(first.reviews).toHaveLength(10);
    expect(second.reviews).toHaveLength(2);
    expect(first).toMatchObject({ total: 12, pageCount: 2 });
    expect(first.distribution).toEqual({ 1: 3, 2: 3, 3: 2, 4: 2, 5: 2 });
    expect(new Set([...first.reviews, ...second.reviews].map((r) => r.id)).size).toBe(12);
  });

  it("is the same for everyone; what belongs to one person is asked for apart", async () => {
    const p = await makeProduct();
    const [a, b, c] = [await makeUser(), await makeUser(), await makeUser({ verified: false })];
    const ra = await save(a, p.id, fields(4));
    await svc.setHelpful(b, ra.id, true);
    expect((await page(p.id)).reviews[0]).not.toHaveProperty("mine");
    expect(await svc.getReviewViewer(p.id, a)).toMatchObject({
      kind: "buyer",
      own: { id: ra.id, rating: 4, hidden: false },
      helpful: [],
    });
    expect(await svc.getReviewViewer(p.id, b)).toEqual({
      kind: "visitor",
      own: null,
      helpful: [ra.id],
    });
    expect(await svc.getReviewViewer(p.id, c)).toMatchObject({ kind: "unverified", own: null });
    expect(await svc.getReviewViewer(p.id, null)).toEqual({
      kind: "guest",
      own: null,
      helpful: [],
    });
    const other = await makeProduct();
    expect((await svc.getReviewViewer(other.id, b)).helpful).toEqual([]);
  });
});

describe("only customers who received the product", () => {
  it("may write: a DELIVERED order with it, as a line or as a part of a bundle", async () => {
    const p = await makeProduct();
    const users = await Promise.all([1, 2, 3, 4, 5].map(() => makeUser()));
    const [line, part, pending, cancelled, stranger] = users as [U, U, U, U, U];
    await makeOrder(line.id, p.id, "DELIVERED", "line");
    await makeOrder(part.id, p.id, "DELIVERED", "component");
    await makeOrder(pending.id, p.id, "SHIPPED");
    await makeOrder(cancelled.id, p.id, "CANCELLED");
    const other = await makeProduct();
    await makeOrder(stranger.id, other.id, "DELIVERED");
    for (const u of [line, part]) {
      expect(await svc.mayReview(p.id, u.id)).toBe(true);
      await svc.saveReview(u, p.id, fields(5));
    }
    for (const u of [pending, cancelled, stranger]) {
      expect(await svc.mayReview(p.id, u.id)).toBe(false);
      await expect(svc.saveReview(u, p.id, fields(5))).rejects.toMatchObject({
        code: "FORBIDDEN",
        details: { issue: "purchase_required" },
      });
    }
    expect((await page(p.id)).reviews.map((r) => r.verifiedPurchase)).toEqual([true, true]);
  });

  it("may still edit and delete after the product went back; only the mark goes", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    const { id } = await save(u, p.id, fields(5));
    expect((await page(p.id)).reviews[0]!.verifiedPurchase).toBe(true);
    await db().order.updateMany({ where: { userId: u.id }, data: { status: "RETURNED" } });
    expect((await page(p.id)).reviews[0]!.verifiedPurchase).toBe(false);
    expect(await svc.saveReview(u, p.id, fields(2))).toMatchObject({ id, created: false });
    await svc.deleteOwnReview(u, id);
    // Once it is gone, a new one needs a delivered order again.
    await expect(svc.saveReview(u, p.id, fields(1))).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("helpful votes", () => {
  it("toggle on and off, and voting twice counts once", async () => {
    const p = await makeProduct();
    const [a, b] = [await makeUser(), await makeUser()];
    const r = await save(a, p.id, fields(5));
    expect(await svc.setHelpful(b, r.id, true)).toEqual({ helpfulCount: 1, votedHelpful: true });
    expect(await svc.setHelpful(b, r.id, true)).toEqual({ helpfulCount: 1, votedHelpful: true });
    expect(await svc.setHelpful(b, r.id, false)).toEqual({ helpfulCount: 0, votedHelpful: false });
    expect(await svc.setHelpful(b, r.id, false)).toEqual({ helpfulCount: 0, votedHelpful: false });
  });

  it("refuse the author, a signed-out visitor, an unverified email, a hidden or unknown review", async () => {
    const p = await makeProduct();
    const [a, b, unverified] = [
      await makeUser(),
      await makeUser(),
      await makeUser({ verified: false }),
    ];
    const r = await save(a, p.id, fields(5));
    await expect(svc.setHelpful(a, r.id, true)).rejects.toMatchObject({
      code: "FORBIDDEN",
      details: { issue: "own_review" },
    });
    await expect(svc.setHelpful(null, r.id, true)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    await expect(svc.setHelpful(unverified, r.id, true)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(svc.setHelpful(b, randomUUID(), true)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await db().review.update({
      where: { id: r.id },
      data: { status: "HIDDEN", moderatedAt: new Date() },
    });
    await expect(svc.setHelpful(b, r.id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await db().reviewVote.count()).toBe(0);
  });

  it("disappear with the review", async () => {
    const p = await makeProduct();
    const [a, b] = [await makeUser(), await makeUser()];
    const r = await save(a, p.id, fields(5));
    await svc.setHelpful(b, r.id, true);
    await svc.deleteOwnReview(a, r.id);
    expect(await db().reviewVote.count()).toBe(0);
  });
});

describe("deleting and editing", () => {
  it("deletes only one's own review; another account's id behaves like a missing one", async () => {
    const p = await makeProduct();
    const [a, b] = [await makeUser(), await makeUser()];
    const r = await save(a, p.id, fields(5));
    await expect(svc.deleteOwnReview(b, r.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
      details: { issue: "review_not_found" },
    });
    await expect(svc.deleteOwnReview(b, randomUUID())).rejects.toMatchObject({
      code: "NOT_FOUND",
      details: { issue: "review_not_found" },
    });
    expect(await db().review.count()).toBe(1);
    await expect(svc.deleteOwnReview(null, r.id)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    expect(await svc.deleteOwnReview(a, r.id)).toMatchObject({ deleted: true });
    expect(await svc.deleteOwnReview(a, r.id).catch((e: { code: string }) => e.code)).toBe(
      "NOT_FOUND",
    );
  });

  it("an edit of a hidden review keeps it hidden", async () => {
    const [u, p] = [await makeUser(), await makeProduct()];
    const r = await save(u, p.id, fields(5));
    await db().review.update({
      where: { id: r.id },
      data: { status: "HIDDEN", moderatedAt: new Date() },
    });
    await save(u, p.id, fields(4, "Edited text, still long enough."));
    expect((await db().review.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("HIDDEN");
    expect(await counters(p.id)).toEqual([0, 0]);
  });
});

describe("my reviews", () => {
  it("lists the account's reviews newest first with their product, hidden ones included, and nobody else's", async () => {
    const [u, other] = [await makeUser(), await makeUser()];
    const [p1, p2] = [await makeProduct(), await makeProduct()];
    await save(u, p1.id, fields(5), { now: () => new Date("2026-12-01T00:00:00Z") });
    const r2 = await save(u, p2.id, fields(2), {
      now: () => new Date("2026-12-02T00:00:00Z"),
    });
    await save(other, p1.id, fields(1));
    await db().review.update({
      where: { id: r2.id },
      data: { status: "HIDDEN", moderatedAt: new Date() },
    });
    const res = await svc.listMyReviews(u.id, 1);
    expect(res.total).toBe(2);
    expect(res.items.map((i) => [i.product.slug, i.status])).toEqual([
      [p2.slug, "HIDDEN"],
      [p1.slug, "PUBLISHED"],
    ]);
  });
});
