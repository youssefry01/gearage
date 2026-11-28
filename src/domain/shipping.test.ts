import { describe, expect, it } from "vitest";
import { GOVERNORATE_CODES } from "./egypt-governorates";
import { fromPounds } from "./money";
import {
  defaultShippingSettings,
  quoteShipping,
  shippingSettingsSchema,
  uncoveredGovernorates,
  type ZoneRates,
} from "./shipping";

const cairo: ZoneRates = {
  code: "greater-cairo",
  fee: fromPounds(60),
  etaMinDays: 1,
  etaMaxDays: 2,
};
const threshold = fromPounds(5000);
const quote = (over: Partial<Parameters<typeof quoteShipping>[0]> = {}) =>
  quoteShipping({
    governorate: "cairo",
    zone: cairo,
    goodsTotal: fromPounds(1000),
    freeShippingThreshold: threshold,
    ...over,
  });

describe("quoteShipping", () => {
  it("charges the zone fee below the threshold and says how much is missing", () => {
    expect(quote()).toEqual({
      status: "ok",
      zoneCode: "greater-cairo",
      fee: fromPounds(60),
      baseFee: fromPounds(60),
      waived: false,
      etaMinDays: 1,
      etaMaxDays: 2,
      amountToFreeShipping: fromPounds(4000),
    });
  });

  it("waives the fee exactly AT the threshold, not one piastre below", () => {
    expect(quote({ goodsTotal: threshold })).toMatchObject({
      fee: 0,
      baseFee: 6000,
      waived: true,
      amountToFreeShipping: null,
    });
    expect(quote({ goodsTotal: threshold - 1 })).toMatchObject({
      fee: 6000,
      waived: false,
      amountToFreeShipping: 1,
    });
  });

  it("never offers a waiver when no threshold is set", () => {
    expect(quote({ freeShippingThreshold: null, goodsTotal: fromPounds(999_999) })).toMatchObject({
      fee: 6000,
      waived: false,
      amountToFreeShipping: null,
    });
  });

  it("a zone that is already free is not reported as waived and shows no missing amount", () => {
    const free: ZoneRates = { ...cairo, fee: 0 };
    expect(quote({ zone: free })).toMatchObject({
      fee: 0,
      baseFee: 0,
      waived: false,
      amountToFreeShipping: null,
    });
  });

  it("an empty goods total still quotes (the cart decides what an empty cart shows)", () => {
    expect(quote({ goodsTotal: 0 })).toMatchObject({ status: "ok", fee: 6000 });
  });

  it("is unavailable for an unknown governorate code, whatever the zone says", () => {
    expect(quote({ governorate: "atlantis" })).toEqual({
      status: "unavailable",
      reason: "unknown_governorate",
    });
    expect(quote({ governorate: "Cairo" })).toEqual({
      status: "unavailable",
      reason: "unknown_governorate",
    });
    expect(quote({ governorate: "" })).toEqual({
      status: "unavailable",
      reason: "unknown_governorate",
    });
  });

  it("is unavailable for a real governorate with no active zone", () => {
    expect(quote({ zone: null })).toEqual({ status: "unavailable", reason: "no_zone" });
  });
});

describe("shippingSettingsSchema", () => {
  it("defaults to no free shipping", () => {
    expect(defaultShippingSettings.freeShippingThreshold).toBeNull();
    expect(shippingSettingsSchema.parse({})).toEqual({ freeShippingThreshold: null });
  });
  it("accepts a positive integer in piastres and rejects floats, zero, negatives and extra keys", () => {
    expect(
      shippingSettingsSchema.parse({ freeShippingThreshold: 500_000 }).freeShippingThreshold,
    ).toBe(500_000);
    for (const bad of [0, -1, 1.5, "5000", Number.NaN]) {
      expect(shippingSettingsSchema.safeParse({ freeShippingThreshold: bad }).success).toBe(false);
    }
    expect(shippingSettingsSchema.safeParse({ extra: 1 }).success).toBe(false);
  });
});

describe("uncoveredGovernorates", () => {
  it("lists every governorate when there are no zones", () => {
    expect(uncoveredGovernorates([])).toEqual([...GOVERNORATE_CODES]);
  });
  it("ignores inactive zones", () => {
    const all = [{ isActive: true, governorates: GOVERNORATE_CODES.slice(0, 26) }];
    expect(uncoveredGovernorates(all)).toEqual([GOVERNORATE_CODES[26]]);
    const inactive = [{ isActive: false, governorates: [...GOVERNORATE_CODES] }];
    expect(uncoveredGovernorates(inactive)).toHaveLength(27);
  });
  it("is empty when every governorate is covered", () => {
    expect(
      uncoveredGovernorates([{ isActive: true, governorates: [...GOVERNORATE_CODES] }]),
    ).toEqual([]);
  });
});
