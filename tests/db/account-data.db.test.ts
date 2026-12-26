import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { USER_LINKED_TABLES } from "@/domain/account-data";
import { SHIPPING_SETTINGS_KEY } from "@/domain/shipping";
import { db, makeProduct, resetData } from "./helpers";

// Real PostgreSQL. The rate limiter is replaced so a test can count hits; sending after the response is not under test.
const hits: string[] = [];
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async (policy: { name: string }) => {
      hits.push(policy.name);
      return { allowed: true, retryAfterSec: 60, unavailable: false };
    },
  }),
}));
vi.mock("@/server/services/after-response", () => ({ dispatchAfterResponse: () => undefined }));

const svc = await import("@/server/services/account-data.service");
const cart = await import("@/server/services/cart.service");
const orders = await import("@/server/services/order.service");
const { hashPassword } = await import("@/server/security/password");

const PASSWORD = "correct horse battery staple";
const NOW = new Date("2026-12-01T10:00:00Z");
const at = { now: () => NOW };
let n = 0;

async function makeUser() {
  n += 1;
  const user = await db().user.create({
    data: {
      name: "Mona Hassan",
      email: `data${n}-${randomUUID().slice(0, 6)}@example.test`,
      emailVerified: true,
      firstName: "Mona",
      lastName: "Hassan",
      phone: "+201012345678",
      termsAcceptedAt: NOW,
      termsVersion: "test",
      privacyAcceptedAt: NOW,
      privacyVersion: "test",
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  await db().account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: await hashPassword(PASSWORD),
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  await db().session.create({
    data: {
      userId: user.id,
      token: `secret-token-${n}-${randomUUID()}`,
      expiresAt: new Date("2027-01-01T00:00:00Z"),
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  return user;
}
type User = Awaited<ReturnType<typeof makeUser>>;

async function makeShop() {
  const zone = await db().shippingZone.create({
    data: {
      code: "cairo-zone",
      nameEn: "Zone",
      nameAr: "منطقة",
      fee: 60_00,
      etaMinDays: 1,
      etaMaxDays: 3,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  await db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: zone.id } });
  await db().storeSetting.upsert({
    where: { key: SHIPPING_SETTINGS_KEY },
    update: {},
    create: { key: SHIPPING_SETTINGS_KEY, value: { freeShippingThreshold: null }, updatedAt: NOW },
  });
  return makeProduct({ price: 500_00, cost: 123_45, onHand: 20 });
}

/** Puts one item in the cart and returns a function that places the order. */
async function prepareOrder(user: User, productId: string) {
  const address = await db().address.create({
    data: {
      userId: user.id,
      label: "Home",
      recipientName: "Mona Hassan",
      phone: "+201012345678",
      governorate: "cairo",
      city: "Nasr City",
      area: "District 7",
      street: "Abbas El Akkad",
      building: "12",
      isDefault: true,
      createdAt: NOW,
      updatedAt: NOW,
    },
  });
  await cart.addToCart(user.id, { productId, quantity: 1, seenPrice: null });
  const view = await cart.getCartView({
    userId: user.id,
    guestLines: [],
    governorate: "cairo",
    promoCode: null,
  });
  if (view.delivery.status !== "ok") throw new Error("test setup: no delivery");
  const expectedTotal = view.totals.goodsTotal + view.delivery.fee;
  return () =>
    orders.placeCodOrder(
      {
        userId: user.id,
        addressId: address.id,
        promoCode: null,
        expectedTotal,
        idempotencyKey: randomUUID(),
        paymentMethod: "COD",
        locale: "en",
        acceptedTerms: true,
      },
      at,
    );
}

const remove = (user: User) =>
  svc.deleteAccount({ userId: user.id, password: PASSWORD, locale: "en" }, at);

beforeEach(async () => {
  hits.length = 0;
  await resetData();
});

describe("every user-linked table is decided about", () => {
  it("matches the schema's foreign keys and userId columns", async () => {
    const keys = await db().$queryRaw<{ table: string; rule: string }[]>`
      SELECT c.conrelid::regclass::text AS "table", c.confdeltype::text AS "rule"
      FROM pg_constraint c WHERE c.contype = 'f' AND c.confrelid = '"user"'::regclass`;
    const actual = Object.fromEntries(
      keys.map((k) => [
        k.table.replaceAll('"', ""),
        k.rule === "c" ? "delete" : k.rule === "n" ? "detach" : k.rule,
      ]),
    );
    expect(actual).toEqual(
      Object.fromEntries(Object.entries(USER_LINKED_TABLES).map(([t, v]) => [t, v.onDelete])),
    );
    const columns = await db().$queryRaw<{ table: string }[]>`
      SELECT table_name AS "table" FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'userId'`;
    for (const c of columns) expect(Object.keys(USER_LINKED_TABLES)).toContain(c.table);
  });
});

describe("export", () => {
  it("holds the person's own data in every listed section, and no secret, cost or other person", async () => {
    const product = await makeShop();
    const user = await makeUser();
    const other = await makeUser();
    await (
      await prepareOrder(user, product.id)
    )();
    await (
      await prepareOrder(other, product.id)
    )();
    await db().wishlistItem.create({
      data: { userId: user.id, productId: product.id, createdAt: NOW },
    });

    const { json, fileName } = await svc.exportAccountData(user.id, PASSWORD, at);
    const file = JSON.parse(json) as Record<string, unknown[]> & { profile: { email: string } };
    expect(fileName).toBe("account-data-2026-12-01.json");
    for (const { export: key } of Object.values(USER_LINKED_TABLES))
      expect(file).toHaveProperty(key);
    expect(file.profile.email).toBe(user.email);
    expect(file["orders"]).toHaveLength(1);
    expect(file["wishlist"]).toHaveLength(1);
    expect(json).not.toContain(other.email);
    expect(json).not.toMatch(
      /argon2|secret-token|tokenHash|costTotal|idempotencyKey|"cost"|password/i,
    );
    expect(json).not.toContain(user.id);
    expect(hits).toEqual(
      expect.arrayContaining(["auth.account.data.user", "auth.account.export.user"]),
    );
  });

  it("refuses a wrong password without using up the daily download", async () => {
    const user = await makeUser();
    await expect(svc.exportAccountData(user.id, "wrong password here", at)).rejects.toMatchObject({
      details: { issue: "wrong_current_password" },
    });
    expect(hits).not.toContain("auth.account.export.user");
  });
});

describe("deletion", () => {
  it("is refused with a wrong password", async () => {
    const user = await makeUser();
    await expect(
      svc.deleteAccount({ userId: user.id, password: "wrong password here", locale: "en" }, at),
    ).rejects.toMatchObject({ details: { issue: "wrong_current_password" } });
    expect(await db().user.count()).toBe(1);
  });

  it("is blocked by an open order, then keeps the cancelled order without its owner", async () => {
    const product = await makeShop();
    const user = await makeUser();
    const placed = await (await prepareOrder(user, product.id))();
    await expect(remove(user)).rejects.toMatchObject({ details: { issue: "deletion_blocked" } });
    expect(await db().user.count()).toBe(1);

    const order = await db().order.findFirstOrThrow({ where: { userId: user.id } });
    expect(placed).toBeTruthy();
    await orders.cancelOrderByCustomer(user.id, order.id, at);
    await remove(user);

    expect(await db().user.count()).toBe(0);
    for (const table of Object.keys(USER_LINKED_TABLES)) {
      const rows = await db().$queryRawUnsafe<{ count: bigint }[]>(
        `SELECT count(*) AS count FROM "${table}" WHERE "userId" IS NOT NULL`,
      );
      expect(Number(rows[0]?.count), table).toBe(0);
    }
    const kept = await db().order.findUniqueOrThrow({ where: { id: order.id } });
    expect(kept).toMatchObject({ userId: null, shipStreet: "Abbas El Akkad", status: "CANCELLED" });
    // Only the confirmation of the deletion is left in the outbox for that address.
    expect(
      (await db().emailOutbox.findMany({ where: { toEmail: user.email } })).map((e) => e.template),
    ).toEqual(["account-deleted"]);
  });

  it("removes the person's review and vote, and the product's counters follow", async () => {
    const product = await makeProduct({ onHand: 1 });
    const user = await makeUser();
    const other = await makeUser();
    const review = (userId: string, rating: number) =>
      db().review.create({
        data: {
          productId: product.id,
          userId,
          rating,
          body: "Works as described, no problems.",
          language: "en",
          createdAt: NOW,
          updatedAt: NOW,
        },
      });
    await review(user.id, 2);
    const theirs = await review(other.id, 4);
    await db().reviewVote.create({
      data: { reviewId: theirs.id, userId: user.id, createdAt: NOW },
    });

    await remove(user);
    expect(await db().review.count()).toBe(1);
    expect(await db().reviewVote.count()).toBe(0);
    expect((await db().product.findUniqueOrThrow({ where: { id: product.id } })).reviewCount).toBe(
      1,
    );
  });

  it("is blocked while an email change can still be undone", async () => {
    const user = await makeUser();
    await db().emailChangeRevert.create({
      data: {
        userId: user.id,
        oldEmail: "old@example.test",
        newEmail: user.email,
        tokenHash: "a".repeat(64),
        expiresAt: new Date("2026-12-05T00:00:00Z"),
        createdAt: NOW,
      },
    });
    expect(await svc.getDeletionBlockers(user.id, at)).toEqual(["recent_email_change"]);
    await expect(remove(user)).rejects.toMatchObject({ details: { issue: "deletion_blocked" } });
  });

  it("never leaves an open order without an owner when an order races the deletion", async () => {
    const product = await makeShop();
    for (let i = 0; i < 8; i += 1) {
      const user = await makeUser();
      const place = await prepareOrder(user, product.id);
      // Alternate who starts first.
      const tasks = i % 2 === 0 ? [place(), remove(user)] : [remove(user), place()];
      const results = await Promise.allSettled(tasks);
      expect(results.some((r) => r.status === "fulfilled")).toBe(true);
      expect(await db().order.count({ where: { userId: null, status: "PENDING" } })).toBe(0);
    }
  });
});
