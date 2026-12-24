import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, expectDbError, makeProduct, resetData } from "./helpers";

// Real PostgreSQL. The rate limiter is replaced (so a test can refuse a write) and the limit is lowered to 3 so the cap
// and its concurrency can be tested with a handful of products; everything else is real.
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
vi.mock("@/domain/wishlist", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  MAX_WISHLIST: 3,
}));

const svc = await import("@/server/services/wishlist.service");

/** Products one after another: the shared category helper is not safe under concurrent creation. */
async function makeProducts(count: number, options: Parameters<typeof makeProduct>[0] = {}) {
  const out = [];
  for (let i = 0; i < count; i += 1) out.push(await makeProduct(options));
  return out;
}

let n = 0;
async function makeUser() {
  n += 1;
  const now = new Date();
  return db().user.create({
    data: {
      name: "Mona Hassan",
      email: `wish${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: true,
      firstName: "Mona",
      lastName: "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: now,
      termsVersion: "test",
      privacyAcceptedAt: now,
      privacyVersion: "test",
      createdAt: now,
      updatedAt: now,
    },
  });
}

const rowsOf = (userId: string) => db().wishlistItem.findMany({ where: { userId } });

beforeEach(async () => {
  limiterAllows = true;
  hits.length = 0;
  await resetData();
});

describe("saving and removing", () => {
  it("saves a product once, however many times it is asked (idempotent)", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    expect(await svc.setWishlist(u.id, p.id, true)).toEqual({ status: "saved", changed: true });
    expect(await svc.setWishlist(u.id, p.id, true)).toEqual({ status: "saved", changed: false });
    expect(await rowsOf(u.id)).toHaveLength(1);
  });

  it("removes it, and removing what is not there is harmless", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    await svc.setWishlist(u.id, p.id, true);
    expect(await svc.setWishlist(u.id, p.id, false)).toEqual({ status: "removed", changed: true });
    expect(await svc.setWishlist(u.id, p.id, false)).toEqual({ status: "removed", changed: false });
    expect(await rowsOf(u.id)).toHaveLength(0);
  });

  it("refuses a product a shopper cannot see, but always lets the person remove one", async () => {
    const u = await makeUser();
    const archived = await makeProduct({ status: "ARCHIVED", onHand: 5 });
    const draft = await makeProduct({ status: "DRAFT", onHand: 5 });
    const deleted = await makeProduct({ deletedAt: new Date(), onHand: 5 });
    for (const p of [archived, draft, deleted]) {
      await expect(svc.setWishlist(u.id, p.id, true)).rejects.toMatchObject({
        code: "NOT_FOUND",
        details: { issue: "product_unavailable" },
      });
    }
    expect(await rowsOf(u.id)).toHaveLength(0);

    const later = await makeProduct({ onHand: 5 });
    await svc.setWishlist(u.id, later.id, true);
    await db().product.update({ where: { id: later.id }, data: { status: "ARCHIVED" } });
    // Saving it again is a no-op (not an error), removing it works.
    expect(await svc.setWishlist(u.id, later.id, true)).toEqual({
      status: "saved",
      changed: false,
    });
    expect(await svc.setWishlist(u.id, later.id, false)).toMatchObject({ changed: true });
  });

  it("refuses a product id that does not exist", async () => {
    const u = await makeUser();
    await expect(svc.setWishlist(u.id, randomUUID(), true)).rejects.toMatchObject({
      details: { issue: "product_unavailable" },
    });
  });

  it("counts every write against the account's budget before doing any work", async () => {
    const u = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    limiterAllows = false;
    await expect(svc.setWishlist(u.id, p.id, true)).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(hits.map((h) => h.policy)).toEqual(["wishlist.write.user"]);
    expect(hits[0]?.subject).toBe(u.id);
    expect(await rowsOf(u.id)).toHaveLength(0);
  });
});

describe("the limit", () => {
  it("refuses a product past the limit with a clear reason, and still allows what is already saved", async () => {
    const u = await makeUser();
    const ps = await makeProducts(4, { onHand: 5 });
    for (const p of ps.slice(0, 3)) await svc.setWishlist(u.id, p.id, true);
    await expect(svc.setWishlist(u.id, ps[3]!.id, true)).rejects.toMatchObject({
      code: "CONFLICT",
      details: { issue: "wishlist_full" },
    });
    expect(await svc.setWishlist(u.id, ps[0]!.id, true)).toMatchObject({ changed: false });
    await svc.setWishlist(u.id, ps[0]!.id, false);
    expect(await svc.setWishlist(u.id, ps[3]!.id, true)).toMatchObject({ changed: true });
  });

  it("holds under concurrent requests: six at once leave exactly three", async () => {
    const u = await makeUser();
    const ps = await makeProducts(6, { onHand: 5 });
    const results = await Promise.allSettled(ps.map((p) => svc.setWishlist(u.id, p.id, true)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    expect(await rowsOf(u.id)).toHaveLength(3);
  });

  it("is per person: one full list does not affect another", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const ps = await makeProducts(3, { onHand: 5 });
    for (const p of ps) await svc.setWishlist(a.id, p.id, true);
    expect(await svc.setWishlist(b.id, ps[0]!.id, true)).toMatchObject({ changed: true });
  });
});

describe("ownership", () => {
  it("never reaches another account's list: ids, pages and removals are scoped to the caller", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    await svc.setWishlist(a.id, p.id, true);
    expect((await svc.getSavedIds(b.id)).wishlist).toEqual([]);
    expect((await svc.getWishlistPage(b.id, 1)).total).toBe(0);
    expect(await svc.setWishlist(b.id, p.id, false)).toMatchObject({ changed: false });
    expect(await rowsOf(a.id)).toHaveLength(1);
    expect((await svc.getSavedIds(a.id)).wishlist).toEqual([p.id]);
  });

  it("goes with the account and with a hard-deleted product", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    const q = await makeProduct({ onHand: 5 });
    await svc.setWishlist(a.id, p.id, true);
    await svc.setWishlist(b.id, p.id, true);
    await svc.setWishlist(b.id, q.id, true);
    await db().user.delete({ where: { id: a.id } });
    expect(await db().wishlistItem.count({ where: { userId: a.id } })).toBe(0);
    await db().inventory.delete({ where: { productId: q.id } });
    await db().product.delete({ where: { id: q.id } });
    expect((await rowsOf(b.id)).map((r) => r.productId)).toEqual([p.id]);
  });

  it("allows one row per person and product at the database level", async () => {
    const a = await makeUser();
    const p = await makeProduct({ onHand: 5 });
    await db().wishlistItem.create({
      data: { userId: a.id, productId: p.id, createdAt: new Date() },
    });
    await expectDbError(
      db().wishlistItem.create({ data: { userId: a.id, productId: p.id, createdAt: new Date() } }),
      /wishlist_item_pkey|Unique constraint/i,
    );
  });
});

describe("the page", () => {
  it("lists newest first, shows a hidden product as 'gone', and clamps a page past the end", async () => {
    const u = await makeUser();
    const [p1, p2, p3] = await makeProducts(3, { onHand: 5 });
    let t = Date.parse("2026-12-18T10:00:00Z");
    for (const p of [p1!, p2!, p3!]) {
      await svc.setWishlist(u.id, p.id, true, { now: () => new Date((t += 60_000)) });
    }
    await db().product.update({ where: { id: p2!.id }, data: { status: "ARCHIVED" } });
    const page = await svc.getWishlistPage(u.id, 99);
    expect(page).toMatchObject({ total: 3, page: 1, pages: 1 });
    expect(page.entries.map((e) => [e.productId, e.kind])).toEqual([
      [p3!.id, "product"],
      [p2!.id, "gone"],
      [p1!.id, "product"],
    ]);
    const gone = page.entries[1]!;
    expect(gone.kind === "gone" && gone.title.en).toBe(p2!.titleEn);
  });

  it("returns an empty first page for an empty list", async () => {
    const u = await makeUser();
    expect(await svc.getWishlistPage(u.id, 1)).toMatchObject({
      total: 0,
      page: 1,
      pages: 1,
      entries: [],
    });
  });
});
