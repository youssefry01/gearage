import { describe, expect, it } from "vitest";
import { fromPounds } from "./money";
import {
  evaluatePromo,
  isLineEligible,
  normalizePromoCode,
  type PromoDefinition,
  type PromoLine,
  type PromoUsage,
} from "./promo";

const NOW = new Date("2026-11-29T12:00:00Z");
const noUse: PromoUsage = { total: 0, byUser: 0 };

const promo = (over: Partial<PromoDefinition> = {}): PromoDefinition => ({
  code: "TEST10",
  kind: "PERCENT",
  value: 1000,
  minOrder: null,
  maxDiscount: null,
  startsAt: new Date("2026-01-01T00:00:00Z"),
  expiresAt: null,
  usageLimit: null,
  perUserLimit: null,
  isActive: true,
  categoryPaths: [],
  ...over,
});

let n = 0;
const line = (over: Partial<PromoLine> = {}): PromoLine => ({
  productId: `p${++n}`,
  type: "PHYSICAL",
  categoryPath: "components/cpus",
  unitPrice: fromPounds(1000),
  quantity: 1,
  ...over,
});

const run = (p: PromoDefinition, lines: PromoLine[], usage: PromoUsage = noUse, now: Date = NOW) =>
  evaluatePromo(p, lines, usage, now);

describe("normalizePromoCode", () => {
  it("trims, removes spaces, upper-cases", () => {
    expect(normalizePromoCode("  welcome10 ")).toBe("WELCOME10");
    expect(normalizePromoCode("wel come 10")).toBe("WELCOME10");
    expect(normalizePromoCode("save-200_x")).toBe("SAVE-200_X");
  });
  it("folds full-width letters and Arabic-Indic digits to ASCII (NFKC)", () => {
    expect(normalizePromoCode("ＷＥＬＣＯＭＥ１０")).toBe("WELCOME10");
    expect(normalizePromoCode("SAVE٢٠٠")).toBe("SAVE200");
  });
  it("refuses anything that is not a possible code", () => {
    for (const bad of [
      "",
      "ab",
      "-ABC",
      "_ABC",
      "A".repeat(33),
      "A".repeat(65),
      "AB!C",
      "كود",
      "a;b",
    ])
      expect(normalizePromoCode(bad), bad).toBeNull();
    expect(normalizePromoCode("ABC")).toBe("ABC");
    expect(normalizePromoCode("A".repeat(32))).toBe("A".repeat(32));
  });
});

describe("evaluatePromo: percent", () => {
  it("takes the percentage off the eligible subtotal", () => {
    const r = run(promo(), [line({ unitPrice: fromPounds(1500), quantity: 2 })]);
    expect(r).toMatchObject({
      ok: true,
      discount: fromPounds(300),
      eligibleSubtotal: fromPounds(3000),
    });
  });
  it("rounds half away from zero on piastres", () => {
    // 10% of 0.05 EGP (5 piastres) is 0.5 piastre: rounds to 1.
    const r = run(promo(), [line({ unitPrice: 5 })]);
    expect(r).toMatchObject({ ok: true, discount: 1 });
  });
  it("is capped by maxDiscount", () => {
    const r = run(promo({ maxDiscount: fromPounds(500) }), [
      line({ unitPrice: fromPounds(20000) }),
    ]);
    expect(r).toMatchObject({ ok: true, discount: fromPounds(500) });
  });
  it("a cap above the percentage changes nothing", () => {
    const r = run(promo({ maxDiscount: fromPounds(5000) }), [
      line({ unitPrice: fromPounds(2000) }),
    ]);
    expect(r).toMatchObject({ ok: true, discount: fromPounds(200) });
  });
  it("never discounts a bundle", () => {
    const r = run(promo(), [
      line({ type: "BUNDLE", unitPrice: fromPounds(30000) }),
      line({ unitPrice: fromPounds(1000) }),
    ]);
    expect(r).toMatchObject({
      ok: true,
      discount: fromPounds(100),
      eligibleSubtotal: fromPounds(1000),
    });
  });
  it("a cart of only bundles has nothing eligible", () => {
    expect(run(promo(), [line({ type: "BUNDLE" })])).toEqual({
      ok: false,
      reason: "nothing_eligible",
    });
  });
  it("100% takes the whole eligible subtotal and no more", () => {
    const r = run(promo({ value: 10000 }), [line({ unitPrice: fromPounds(700) })]);
    expect(r).toMatchObject({ ok: true, discount: fromPounds(700) });
  });
  it("a discount that rounds to nothing is refused (no 0 EGP codes)", () => {
    // 1 basis point of 1 piastre is 0.0001 piastre: rounds to 0.
    expect(run(promo({ value: 1 }), [line({ unitPrice: 1 })])).toEqual({
      ok: false,
      reason: "nothing_eligible",
    });
  });
});

describe("evaluatePromo: fixed", () => {
  const fixed = (over: Partial<PromoDefinition> = {}) =>
    promo({ kind: "FIXED", value: fromPounds(200), ...over });
  it("takes the fixed amount off", () => {
    expect(run(fixed(), [line({ unitPrice: fromPounds(3000) })])).toMatchObject({
      ok: true,
      discount: fromPounds(200),
    });
  });
  it("is never more than the eligible subtotal", () => {
    expect(
      run(fixed({ value: fromPounds(5000) }), [line({ unitPrice: fromPounds(300) })]),
    ).toMatchObject({
      ok: true,
      discount: fromPounds(300),
    });
  });
  it("may include bundles (an order-level amount)", () => {
    const r = run(fixed(), [line({ type: "BUNDLE", unitPrice: fromPounds(30000) })]);
    expect(r).toMatchObject({
      ok: true,
      discount: fromPounds(200),
      eligibleSubtotal: fromPounds(30000),
    });
  });
});

describe("evaluatePromo: types that are never discounted", () => {
  it("gift cards and digital goods are excluded from every code", () => {
    for (const kind of ["PERCENT", "FIXED"] as const) {
      const p = promo({ kind, value: kind === "PERCENT" ? 1000 : fromPounds(100) });
      for (const type of ["GIFT_CARD", "DIGITAL"] as const)
        expect(run(p, [line({ type })])).toEqual({ ok: false, reason: "nothing_eligible" });
    }
  });
  it("lines with quantity 0 are ignored", () => {
    expect(isLineEligible(promo(), line({ quantity: 0 }))).toBe(false);
  });
});

describe("evaluatePromo: category restriction", () => {
  const peripherals = promo({ categoryPaths: ["peripherals"] });
  it("a category matches itself and its descendants, not look-alikes", () => {
    for (const path of ["peripherals", "peripherals/keyboards", "peripherals/mice/wireless"])
      expect(isLineEligible(peripherals, line({ categoryPath: path })), path).toBe(true);
    for (const path of ["peripherals-extra", "components/peripherals", "periph", "components/cpus"])
      expect(isLineEligible(peripherals, line({ categoryPath: path })), path).toBe(false);
  });
  it("discounts only the matching lines", () => {
    const r = run(peripherals, [
      line({ categoryPath: "peripherals/mice", unitPrice: fromPounds(800) }),
      line({ categoryPath: "components/gpus", unitPrice: fromPounds(20000) }),
    ]);
    expect(r).toMatchObject({
      ok: true,
      discount: fromPounds(80),
      eligibleSubtotal: fromPounds(800),
    });
  });
  it("nothing in the category means nothing eligible", () => {
    expect(run(peripherals, [line({ categoryPath: "components/gpus" })])).toEqual({
      ok: false,
      reason: "nothing_eligible",
    });
  });
  it("several categories are an OR", () => {
    const p = promo({ categoryPaths: ["peripherals", "monitors"] });
    expect(isLineEligible(p, line({ categoryPath: "monitors/gaming" }))).toBe(true);
    expect(isLineEligible(p, line({ categoryPath: "peripherals/mice" }))).toBe(true);
    expect(isLineEligible(p, line({ categoryPath: "laptops" }))).toBe(false);
  });
});

describe("evaluatePromo: minimum order", () => {
  it("is compared with the ELIGIBLE subtotal, inclusive", () => {
    const p = promo({ minOrder: fromPounds(2000) });
    expect(run(p, [line({ unitPrice: fromPounds(2000) })])).toMatchObject({ ok: true });
    expect(run(p, [line({ unitPrice: fromPounds(1999.99) })])).toEqual({
      ok: false,
      reason: "below_minimum",
    });
  });
  it("a bundle does not count toward a percent code's minimum", () => {
    const p = promo({ minOrder: fromPounds(2000) });
    expect(
      run(p, [
        line({ type: "BUNDLE", unitPrice: fromPounds(30000) }),
        line({ unitPrice: fromPounds(500) }),
      ]),
    ).toEqual({ ok: false, reason: "below_minimum" });
  });
});

describe("evaluatePromo: dates (UTC instants)", () => {
  const starts = new Date("2026-12-01T00:00:00Z");
  const ends = new Date("2026-12-31T23:59:59Z");
  const p = promo({ startsAt: starts, expiresAt: ends });
  const at = (iso: string) => run(p, [line()], noUse, new Date(iso));
  it("not before the start, yes at the start instant", () => {
    expect(at("2026-11-30T23:59:59.999Z")).toEqual({ ok: false, reason: "not_started" });
    expect(at("2026-12-01T00:00:00.000Z")).toMatchObject({ ok: true });
  });
  it("yes just before the end, no at the end instant", () => {
    expect(at("2026-12-31T23:59:58.999Z")).toMatchObject({ ok: true });
    expect(at("2026-12-31T23:59:59.000Z")).toEqual({ ok: false, reason: "expired" });
  });
  it("no expiry means it never expires", () => {
    expect(
      run(promo({ expiresAt: null }), [line()], noUse, new Date("2099-01-01T00:00:00Z")),
    ).toMatchObject({
      ok: true,
    });
  });
  it("an offset in the input does not matter: instants are compared", () => {
    expect(at("2026-12-01T02:00:00+02:00")).toMatchObject({ ok: true });
    expect(at("2026-12-01T01:59:59+02:00")).toEqual({ ok: false, reason: "not_started" });
  });
});

describe("evaluatePromo: switches and limits", () => {
  it("an inactive code is refused", () => {
    expect(run(promo({ isActive: false }), [line()])).toEqual({ ok: false, reason: "inactive" });
  });
  it("the global limit counts redemptions already taken", () => {
    const p = promo({ usageLimit: 100 });
    expect(run(p, [line()], { total: 99, byUser: 0 })).toMatchObject({ ok: true });
    expect(run(p, [line()], { total: 100, byUser: 0 })).toEqual({
      ok: false,
      reason: "usage_limit",
    });
    expect(run(p, [line()], { total: 250, byUser: 0 })).toEqual({
      ok: false,
      reason: "usage_limit",
    });
  });
  it("the per-person limit applies to a known person", () => {
    const p = promo({ perUserLimit: 1 });
    expect(run(p, [line()], { total: 5, byUser: 0 })).toMatchObject({ ok: true });
    expect(run(p, [line()], { total: 5, byUser: 1 })).toEqual({ ok: false, reason: "user_limit" });
  });
  it("the per-person limit is skipped for a guest (checkout always knows the person)", () => {
    expect(run(promo({ perUserLimit: 1 }), [line()], { total: 5, byUser: null })).toMatchObject({
      ok: true,
    });
  });
  it("the global limit still applies to a guest", () => {
    expect(run(promo({ usageLimit: 1 }), [line()], { total: 1, byUser: null })).toEqual({
      ok: false,
      reason: "usage_limit",
    });
  });
});

describe("evaluatePromo: line shares", () => {
  it("add up exactly to the discount, whatever the split", () => {
    const lines = [
      line({ unitPrice: 3333, quantity: 3 }),
      line({ unitPrice: 12345, quantity: 1 }),
      line({ unitPrice: 77, quantity: 7 }),
    ];
    for (const value of [1, 333, 1000, 3333, 9999, 10000]) {
      const r = run(promo({ value }), lines);
      if (!r.ok) continue;
      expect(r.shares.reduce((s, x) => s + x.amount, 0)).toBe(r.discount);
      expect(r.shares).toHaveLength(3);
      for (const s of r.shares) expect(s.amount).toBeGreaterThanOrEqual(0);
    }
  });
  it("randomized: shares always reconcile and never exceed a line's value", () => {
    let seed = 20261129;
    const rnd = (max: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return Math.floor((seed / 4294967296) * max);
    };
    for (let i = 0; i < 400; i += 1) {
      const lines = Array.from({ length: 1 + rnd(6) }, () =>
        line({
          unitPrice: 1 + rnd(5_000_000),
          quantity: 1 + rnd(10),
          type: rnd(5) === 0 ? "BUNDLE" : "PHYSICAL",
        }),
      );
      const kind = rnd(2) === 0 ? "PERCENT" : "FIXED";
      const p = promo({
        kind,
        value: kind === "PERCENT" ? 1 + rnd(10000) : 1 + rnd(2_000_000),
        maxDiscount: kind === "PERCENT" && rnd(2) === 0 ? 1 + rnd(500_000) : null,
      });
      const r = run(p, lines);
      if (!r.ok) continue;
      expect(r.shares.reduce((s, x) => s + x.amount, 0)).toBe(r.discount);
      expect(r.discount).toBeLessThanOrEqual(r.eligibleSubtotal);
      for (const s of r.shares) {
        const l = lines.find((x) => x.productId === s.productId);
        expect(s.amount).toBeLessThanOrEqual((l?.unitPrice ?? 0) * (l?.quantity ?? 0));
      }
    }
  });
  it("only eligible lines get a share", () => {
    const bundle = line({ type: "BUNDLE" });
    const part = line();
    const r = run(promo(), [bundle, part]);
    expect(r.ok && r.shares.map((s) => s.productId)).toEqual([part.productId]);
  });
});
