import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SHIPPING_SETTINGS_KEY } from "@/domain/shipping";
import type { PromoLine } from "@/domain/promo";
import {
  db,
  expectDbError,
  makeBundle,
  makeCategory,
  makeProduct,
  poolOrderId,
  resetData,
  seedOrderPool,
} from "./helpers";

// Real PostgreSQL. Only the rate limiter is replaced, so a test can say which budget is spent.
let blocked: Set<string> = new Set();
const hits: { policy: string; subject: string }[] = [];
vi.mock("@/server/security/rate-limit/limiter", () => ({
  getLimiter: () => ({
    hit: async (policy: { name: string }, subject: string) => {
      hits.push({ policy: policy.name, subject });
      return { allowed: !blocked.has(policy.name), retryAfterSec: 60, unavailable: false };
    },
  }),
}));

const cart = await import("@/server/services/cart.service");
const promo = await import("@/server/services/promo.service");

let n = 0;
async function makeUser() {
  n += 1;
  const now = new Date();
  return db().user.create({
    data: {
      name: "Mona Hassan",
      email: `promo${n}-${randomUUID().slice(0, 6)}@example.test`,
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

type PromoInput = Partial<{
  code: string;
  kind: "PERCENT" | "FIXED";
  value: number;
  minOrder: number | null;
  maxDiscount: number | null;
  startsAt: Date;
  expiresAt: Date | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  isActive: boolean;
  categoryPaths: string[];
}>;

async function makePromo(over: PromoInput = {}) {
  const { categoryPaths, ...rest } = over;
  const now = new Date();
  const row = await db().promoCode.create({
    data: {
      code: `CODE${++n}`,
      description: "test",
      kind: "PERCENT",
      value: 1000,
      startsAt: new Date("2026-01-01T00:00:00Z"),
      createdAt: now,
      updatedAt: now,
      ...rest,
    },
  });
  for (const path of categoryPaths ?? []) {
    const c = await makeCategory(path);
    await db().promoCodeCategory.create({ data: { promoCodeId: row.id, categoryId: c.id } });
  }
  return row;
}

const guestView = async (
  productId: string,
  quantity: number,
  promoCode: string | null,
  over: Partial<Parameters<typeof cart.getCartView>[0]> = {},
) =>
  cart.getCartView({
    userId: null,
    guestLines: [{ productId, quantity, seenPrice: null }],
    governorate: null,
    promoCode,
    ...over,
  });

const line = (over: Partial<PromoLine> = {}): PromoLine => ({
  productId: randomUUID(),
  type: "PHYSICAL",
  categoryPath: "components/cpus",
  unitPrice: 100_000,
  quantity: 1,
  ...over,
});

beforeEach(async () => {
  await resetData();
  await seedOrderPool();
  blocked = new Set();
  hits.length = 0;
});

describe("promo tables", () => {
  it("the code is stored upper-case, 3 to 32 characters, unique", async () => {
    for (const code of ["lower", "AB", "A".repeat(33), "-ABC", "AB C", "AB!"])
      await expectDbError(makePromo({ code }), /promo_code_code_check/);
    await makePromo({ code: "DUP-1" });
    await expectDbError(makePromo({ code: "DUP-1" }), /promo_code_code_key|Unique constraint/);
  });

  it("a percentage is 1..10000 basis points, a fixed amount at least one piastre", async () => {
    for (const value of [0, 10_001, -5])
      await expectDbError(makePromo({ kind: "PERCENT", value }), /promo_code_value_check/);
    await expectDbError(makePromo({ kind: "FIXED", value: 0 }), /promo_code_value_check/);
    await makePromo({ kind: "PERCENT", value: 10_000 });
    await makePromo({ kind: "FIXED", value: 5_000_000 });
  });

  it("a cap only on a percentage, minimum not negative, window and limits sane", async () => {
    await expectDbError(
      makePromo({ kind: "FIXED", value: 100, maxDiscount: 100 }),
      /promo_code_max_discount_check/,
    );
    await expectDbError(makePromo({ maxDiscount: 0 }), /promo_code_max_discount_check/);
    await expectDbError(makePromo({ minOrder: -1 }), /promo_code_min_order_check/);
    const t = new Date("2026-06-01T00:00:00Z");
    await expectDbError(makePromo({ startsAt: t, expiresAt: t }), /promo_code_window_check/);
    await expectDbError(makePromo({ usageLimit: 0 }), /promo_code_limits_check/);
    await expectDbError(makePromo({ perUserLimit: 0 }), /promo_code_limits_check/);
  });

  it("a redemption is unique per order, never negative, never released before it was taken", async () => {
    const p = await makePromo();
    const orderId = poolOrderId();
    const at = new Date("2026-11-01T10:00:00Z");
    const base = { promoCodeId: p.id, userId: null, amount: 100, redeemedAt: at };
    await db().promoRedemption.create({ data: { ...base, orderId } });
    await expectDbError(
      db().promoRedemption.create({ data: { ...base, orderId } }),
      /promo_redemption_orderId_key|Unique constraint/,
    );
    await expectDbError(
      db().promoRedemption.create({ data: { ...base, orderId: poolOrderId(), amount: -1 } }),
      /promo_redemption_amount_check/,
    );
    await expectDbError(
      db().promoRedemption.create({
        data: { ...base, orderId: poolOrderId(), releasedAt: new Date("2026-10-31T00:00:00Z") },
      }),
      /promo_redemption_released_check/,
    );
  });

  it("a used code cannot be deleted, a category cannot vanish under a restricted code", async () => {
    const p = await makePromo({ categoryPaths: ["peripherals"] });
    await db().promoRedemption.create({
      data: {
        promoCodeId: p.id,
        userId: null,
        orderId: poolOrderId(),
        amount: 1,
        redeemedAt: new Date(),
      },
    });
    await expectDbError(
      db().promoCode.delete({ where: { id: p.id } }),
      /foreign key|promo_redemption/i,
    );
    const cat = await db().category.findUniqueOrThrow({ where: { path: "peripherals" } });
    await expectDbError(
      db().category.delete({ where: { id: cat.id } }),
      /foreign key|promo_code_category/i,
    );
  });

  it("deleting an account keeps the redemption (global count) and forgets who", async () => {
    const user = await makeUser();
    const p = await makePromo();
    const r = await db().promoRedemption.create({
      data: {
        promoCodeId: p.id,
        userId: user.id,
        orderId: poolOrderId(),
        amount: 1,
        redeemedAt: new Date(),
      },
    });
    await db().user.delete({ where: { id: user.id } });
    expect(
      (await db().promoRedemption.findUniqueOrThrow({ where: { id: r.id } })).userId,
    ).toBeNull();
  });

  it("deleting an unused code removes its category links", async () => {
    const p = await makePromo({ categoryPaths: ["peripherals"] });
    await db().promoCode.delete({ where: { id: p.id } });
    expect(await db().promoCodeCategory.count()).toBe(0);
  });
});

describe("the cart view with a code", () => {
  it("applies a percentage, keeps the subtotal and takes the discount off goodsTotal", async () => {
    const p = await makeProduct({ onHand: 9, price: 200_000 });
    await makePromo({ code: "TEN", value: 1000 });
    const v = await guestView(p.id, 2, "ten");
    expect(v.promo).toEqual({ status: "applied", code: "TEN", kind: "PERCENT", discount: 40_000 });
    expect(v.totals).toMatchObject({
      subtotal: 400_000,
      promoDiscount: 40_000,
      goodsTotal: 360_000,
    });
  });

  it("no code: no change, status none", async () => {
    const p = await makeProduct({ onHand: 9, price: 200_000 });
    for (const code of [null, ""]) {
      const v = await guestView(p.id, 1, code);
      expect(v.promo).toEqual({ status: "none" });
      expect(v.totals).toMatchObject({ promoDiscount: 0, goodsTotal: 200_000, subtotal: 200_000 });
    }
  });

  it("uses today's sale price, caps a percentage, and ignores out-of-stock and hidden lines", async () => {
    const live = await makeProduct({ onHand: 9, price: 1_000_000 });
    const soldOut = await makeProduct({ onHand: 0, price: 5_000_000 });
    const hidden = await makeProduct({ onHand: 9, price: 5_000_000, status: "ARCHIVED" });
    await makePromo({ code: "CAPPED", value: 5000, maxDiscount: 120_000 });
    const v = await cart.getCartView({
      userId: null,
      guestLines: [live, soldOut, hidden].map((p) => ({
        productId: p.id,
        quantity: 1,
        seenPrice: null,
      })),
      governorate: null,
      promoCode: "CAPPED",
    });
    expect(v.promo).toMatchObject({ status: "applied", discount: 120_000 });
    expect(v.totals).toMatchObject({ subtotal: 1_000_000, goodsTotal: 880_000 });
  });

  it("a percent code leaves a bundle alone; a fixed code may include it", async () => {
    const part = await makeProduct({ onHand: 9, price: 100_000 });
    const bundle = await makeBundle({ components: [{ product: part }], price: 90_000 });
    await makePromo({ code: "PCT", value: 1000 });
    await makePromo({ code: "FIX", kind: "FIXED", value: 20_000 });
    const lines = [
      { productId: part.id, quantity: 1, seenPrice: null },
      { productId: bundle.id, quantity: 1, seenPrice: null },
    ];
    const pct = await cart.getCartView({
      userId: null,
      guestLines: lines,
      governorate: null,
      promoCode: "PCT",
    });
    expect(pct.promo).toMatchObject({ status: "applied", discount: 10_000 });
    const fix = await cart.getCartView({
      userId: null,
      guestLines: lines,
      governorate: null,
      promoCode: "FIX",
    });
    expect(fix.promo).toMatchObject({ status: "applied", discount: 20_000 });
    const onlyBundle = await cart.getCartView({
      userId: null,
      guestLines: [lines[1]!],
      governorate: null,
      promoCode: "PCT",
    });
    expect(onlyBundle.promo).toEqual({ status: "rejected" });
  });

  it("a category-restricted code discounts only that subtree", async () => {
    const mouse = await makeProduct({
      onHand: 9,
      price: 100_000,
      categoryPath: "peripherals/mice",
    });
    const gpu = await makeProduct({ onHand: 9, price: 2_000_000, categoryPath: "components/gpus" });
    await makePromo({ code: "PERI", value: 1500, categoryPaths: ["peripherals"] });
    const v = await cart.getCartView({
      userId: null,
      guestLines: [mouse, gpu].map((p) => ({ productId: p.id, quantity: 1, seenPrice: null })),
      governorate: null,
      promoCode: "PERI",
    });
    expect(v.promo).toMatchObject({ status: "applied", discount: 15_000 });
    expect((await guestView(gpu.id, 1, "PERI")).promo).toEqual({ status: "rejected" });
  });

  it("the free-shipping threshold is compared with the goods total AFTER the code", async () => {
    const p = await makeProduct({ onHand: 9, price: 520_000 });
    const now = new Date();
    const z = await db().shippingZone.create({
      data: {
        code: "z-cairo",
        nameEn: "Z",
        nameAr: "ز",
        fee: 6000,
        etaMinDays: 1,
        etaMaxDays: 2,
        createdAt: now,
        updatedAt: now,
      },
    });
    await db().shippingZoneGovernorate.create({ data: { governorate: "cairo", zoneId: z.id } });
    await db().storeSetting.create({
      data: { key: SHIPPING_SETTINGS_KEY, value: { freeShippingThreshold: 500_000 } },
    });
    await makePromo({ code: "MINUS", kind: "FIXED", value: 30_000 });
    const without = await guestView(p.id, 1, null, { governorate: "cairo" });
    expect(without.delivery).toMatchObject({ status: "ok", fee: 0, waived: true });
    const withCode = await guestView(p.id, 1, "MINUS", { governorate: "cairo" });
    expect(withCode.totals.goodsTotal).toBe(490_000);
    expect(withCode.delivery).toMatchObject({
      status: "ok",
      fee: 6000,
      waived: false,
      amountToFreeShipping: 10_000,
    });
  });

  it("exactly at the threshold after the code is still free (>=)", async () => {
    const p = await makeProduct({ onHand: 9, price: 530_000 });
    const now = new Date();
    const z = await db().shippingZone.create({
      data: {
        code: "z-giza",
        nameEn: "Z",
        nameAr: "ز",
        fee: 6000,
        etaMinDays: 1,
        etaMaxDays: 2,
        createdAt: now,
        updatedAt: now,
      },
    });
    await db().shippingZoneGovernorate.create({ data: { governorate: "giza", zoneId: z.id } });
    await db().storeSetting.create({
      data: { key: SHIPPING_SETTINGS_KEY, value: { freeShippingThreshold: 500_000 } },
    });
    await makePromo({ code: "EXACT", kind: "FIXED", value: 30_000 });
    expect((await guestView(p.id, 1, "EXACT", { governorate: "giza" })).delivery).toMatchObject({
      fee: 0,
      waived: true,
    });
  });
});

describe("no enumeration: one answer for every reason", () => {
  it("unknown, inactive, not started, expired, used up, wrong category, below minimum, malformed: identical", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000, categoryPath: "components/cpus" });
    const used = await makePromo({ code: "USEDUP", usageLimit: 1 });
    await db().promoRedemption.create({
      data: {
        promoCodeId: used.id,
        userId: null,
        orderId: poolOrderId(),
        amount: 1,
        redeemedAt: new Date(),
      },
    });
    await makePromo({ code: "OFF", isActive: false });
    await makePromo({ code: "SOON", startsAt: new Date("2099-01-01T00:00:00Z") });
    await makePromo({
      code: "OLD",
      startsAt: new Date("2020-01-01T00:00:00Z"),
      expiresAt: new Date("2020-02-01T00:00:00Z"),
    });
    await makePromo({ code: "WRONGCAT", categoryPaths: ["peripherals"] });
    await makePromo({ code: "BIGMIN", minOrder: 99_000_000 });
    const answers = await Promise.all(
      ["NOPE12", "OFF", "SOON", "OLD", "USEDUP", "WRONGCAT", "BIGMIN", "!!", "x".repeat(70)].map(
        async (code) => JSON.stringify((await guestView(p.id, 1, code)).promo),
      ),
    );
    expect(new Set(answers)).toEqual(new Set([JSON.stringify({ status: "rejected" })]));
  });

  it("the whole response differs from a no-code response only in `promo`", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    const none = await guestView(p.id, 1, null);
    const bad = await guestView(p.id, 1, "NOPE12");
    expect({ ...bad, promo: none.promo }).toEqual(none);
  });
});

describe("limits are read at apply and counted at order creation", () => {
  const lines = [line()];

  it("applying counts nothing and reserves nothing", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    const code = await makePromo({ code: "ONCE", usageLimit: 1 });
    for (let i = 0; i < 5; i += 1)
      expect((await guestView(p.id, 1, "ONCE")).promo.status).toBe("applied");
    expect(await db().promoRedemption.count({ where: { promoCodeId: code.id } })).toBe(0);
  });

  it("a used-up code is refused for a guest and for a person alike; a released use gives it back", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    const user = await makeUser();
    const code = await makePromo({ code: "ONCE", usageLimit: 1 });
    const orderId = poolOrderId();
    await db().$transaction((tx) =>
      promo.redeemPromo(tx, { rawCode: "ONCE", userId: user.id, orderId, lines }),
    );
    expect((await guestView(p.id, 1, "ONCE")).promo).toEqual({ status: "rejected" });
    await db().$transaction((tx) => promo.releasePromo(tx, orderId));
    expect((await guestView(p.id, 1, "ONCE")).promo.status).toBe("applied");
    expect(await db().promoRedemption.count({ where: { promoCodeId: code.id } })).toBe(1);
  });

  it("the per-person limit applies to a signed-in person, not to a guest, and not to someone else", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    const a = await makeUser();
    const b = await makeUser();
    await makePromo({ code: "WELCOME", perUserLimit: 1 });
    await db().$transaction((tx) =>
      promo.redeemPromo(tx, { rawCode: "WELCOME", userId: a.id, orderId: poolOrderId(), lines }),
    );
    const as = (userId: string | null) =>
      cart.getCartView({
        userId,
        guestLines: [{ productId: p.id, quantity: 1, seenPrice: null }],
        governorate: null,
        promoCode: "WELCOME",
      });
    // A signed-in person's own cart is used, so give each an item.
    await cart.addToCart(a.id, { productId: p.id, quantity: 1, seenPrice: null });
    await cart.addToCart(b.id, { productId: p.id, quantity: 1, seenPrice: null });
    expect((await as(a.id)).promo).toEqual({ status: "rejected" });
    expect((await as(b.id)).promo.status).toBe("applied");
    expect((await as(null)).promo.status).toBe("applied");
  });
});

describe("redeemPromo (the order transaction, used by M6b)", () => {
  const lines = [line({ unitPrice: 200_000, quantity: 2 })];
  const redeem = (rawCode: string, userId: string | null, orderId = poolOrderId()) =>
    db().$transaction((tx) => promo.redeemPromo(tx, { rawCode, userId, orderId, lines }));

  it("records the use with the discount the order received", async () => {
    const user = await makeUser();
    const code = await makePromo({ code: "TEN", value: 1000 });
    const orderId = poolOrderId();
    const r = await redeem("ten", user.id, orderId);
    expect(r.discount).toBe(40_000);
    const row = await db().promoRedemption.findUniqueOrThrow({ where: { orderId } });
    expect(row).toMatchObject({
      promoCodeId: code.id,
      userId: user.id,
      amount: 40_000,
      releasedAt: null,
    });
  });

  it("refuses every kind of unusable code with the same CONFLICT, and records nothing", async () => {
    await makePromo({ code: "OFF", isActive: false });
    await makePromo({ code: "BIGMIN", minOrder: 99_000_000 });
    for (const code of ["NOPE12", "OFF", "BIGMIN", "!!"]) {
      await expect(redeem(code, null)).rejects.toMatchObject({
        code: "CONFLICT",
        details: { issue: "promo_unavailable" },
      });
    }
    expect(await db().promoRedemption.count()).toBe(0);
  });

  it("a rolled-back order leaves no use behind", async () => {
    const code = await makePromo({ code: "TEN", usageLimit: 1 });
    await expect(
      db().$transaction(async (tx) => {
        await promo.redeemPromo(tx, {
          rawCode: "TEN",
          userId: null,
          orderId: poolOrderId(),
          lines,
        });
        throw new Error("order failed later");
      }),
    ).rejects.toThrow("order failed later");
    expect(await db().promoRedemption.count({ where: { promoCodeId: code.id } })).toBe(0);
    await redeem("TEN", null);
  });

  it("an order cannot take two uses (unique order id) and a retried order is not double counted", async () => {
    await makePromo({ code: "TEN" });
    const orderId = poolOrderId();
    await redeem("TEN", null, orderId);
    await expect(redeem("TEN", null, orderId)).rejects.toThrow();
    expect(await db().promoRedemption.count()).toBe(1);
  });

  it("the usage limit holds under concurrency: exactly N of many succeed", async () => {
    await makePromo({ code: "FIRST3", usageLimit: 3 });
    const results = await Promise.allSettled(
      Array.from({ length: 12 }, () => redeem("FIRST3", null)),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    expect(await db().promoRedemption.count()).toBe(3);
  });

  it("the per-person limit holds under concurrency for one person, and not across people", async () => {
    const a = await makeUser();
    const b = await makeUser();
    await makePromo({ code: "ONEEACH", perUserLimit: 1 });
    const forA = await Promise.allSettled(Array.from({ length: 8 }, () => redeem("ONEEACH", a.id)));
    expect(forA.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await redeem("ONEEACH", b.id);
    expect(await db().promoRedemption.count()).toBe(2);
  });

  it("the window is checked in the transaction (UTC instants, injected clock)", async () => {
    await makePromo({
      code: "WINDOW",
      startsAt: new Date("2026-12-01T00:00:00Z"),
      expiresAt: new Date("2026-12-31T23:59:59Z"),
    });
    const at = (iso: string) =>
      db().$transaction((tx) =>
        promo.redeemPromo(
          tx,
          { rawCode: "WINDOW", userId: null, orderId: poolOrderId(), lines },
          { now: () => new Date(iso) },
        ),
      );
    await expect(at("2026-11-30T23:59:59Z")).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(at("2026-12-01T00:00:00Z")).resolves.toMatchObject({ ok: true });
    await expect(at("2026-12-31T23:59:59Z")).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("release is idempotent and only touches that order", async () => {
    await makePromo({ code: "TEN" });
    const a = poolOrderId();
    const b = poolOrderId();
    await redeem("TEN", null, a);
    await redeem("TEN", null, b);
    expect(await db().$transaction((tx) => promo.releasePromo(tx, a))).toBe(true);
    expect(await db().$transaction((tx) => promo.releasePromo(tx, a))).toBe(false);
    expect(
      (await db().promoRedemption.findUniqueOrThrow({ where: { orderId: b } })).releasedAt,
    ).toBeNull();
  });
});

describe("rate limits on code checks", () => {
  it("over the per-IP budget the cart still loads and only the code is refused", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    await makePromo({ code: "TEN" });
    const v = await guestView(p.id, 1, "TEN", { promoIpLimited: true });
    expect(v.promo).toEqual({ status: "rate_limited" });
    expect(v.totals.goodsTotal).toBe(100_000);
    expect(v.lines).toHaveLength(1);
  });

  it("a signed-in person has their own budget, counted per account; no code, no hit", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    const user = await makeUser();
    await makePromo({ code: "TEN" });
    await cart.addToCart(user.id, { productId: p.id, quantity: 1, seenPrice: null });
    hits.length = 0;
    await cart.getCartView({ userId: user.id, guestLines: [], governorate: null, promoCode: null });
    expect(hits.filter((h) => h.policy === "cart.promo.user")).toHaveLength(0);
    await cart.getCartView({
      userId: user.id,
      guestLines: [],
      governorate: null,
      promoCode: "TEN",
    });
    expect(hits.filter((h) => h.policy === "cart.promo.user")).toEqual([
      { policy: "cart.promo.user", subject: user.id },
    ]);
    blocked.add("cart.promo.user");
    const v = await cart.getCartView({
      userId: user.id,
      guestLines: [],
      governorate: null,
      promoCode: "TEN",
    });
    expect(v.promo).toEqual({ status: "rate_limited" });
  });

  it("a database failure during the check shows the cart without the code and says so", async () => {
    const p = await makeProduct({ onHand: 9, price: 100_000 });
    const repo = await import("@/server/repositories/promo.repository");
    const spy = vi.spyOn(repo, "findPromoByCode").mockRejectedValueOnce(new Error("boom"));
    const v = await guestView(p.id, 1, "TEN");
    spy.mockRestore();
    expect(v.promo).toEqual({ status: "error" });
    expect(v.totals.goodsTotal).toBe(100_000);
  });
});
