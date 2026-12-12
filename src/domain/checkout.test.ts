import { describe, expect, it } from "vitest";
import { checkoutOutcome, placeOrderSchema } from "./checkout";

const valid = {
  addressId: "6f1c1c0e-7a52-4a3e-9d0f-3b1c2d4e5f60",
  promoCode: null,
  expectedTotal: 12_345_00,
  idempotencyKey: "0b6f2c1e-5d1a-4c1b-8e51-2f0a9d7c3b11",
  acceptedTerms: true,
  locale: "en",
};

describe("placeOrderSchema", () => {
  it("accepts exactly what the browser is meant to send", () => {
    expect(placeOrderSchema.safeParse(valid).success).toBe(true);
    expect(
      placeOrderSchema.safeParse({ ...valid, promoCode: "SAVE200", locale: "ar" }).success,
    ).toBe(true);
  });
  it("refuses unticked terms, a float total, a short or odd key, a bad id and extra fields", () => {
    for (const bad of [
      { ...valid, acceptedTerms: false },
      { ...valid, expectedTotal: 10.5 },
      { ...valid, expectedTotal: -1 },
      { ...valid, idempotencyKey: "short" },
      { ...valid, idempotencyKey: "has spaces in it!!" },
      { ...valid, addressId: "not-a-uuid" },
      { ...valid, locale: "fr" },
      { ...valid, total: 1 }, // nothing but the declared fields
      { ...valid, userId: "someone-else" },
    ])
      expect(placeOrderSchema.safeParse(bad).success).toBe(false);
  });
});

describe("checkoutOutcome", () => {
  it.each([
    ["cart_empty", "cartEmpty", true, false],
    ["cart_changed", "cartChanged", true, false],
    ["unsupported_product", "unsupportedProduct", true, false],
    ["promo_unavailable", "promoUnavailable", true, true],
    ["total_changed", "totalChanged", true, false],
    ["insufficient_stock", "outOfStock", true, false],
    ["terms_not_accepted", "termsNotAccepted", false, false],
    ["email_unverified", "emailUnverified", false, false],
    ["address_unavailable", "addressUnavailable", false, false],
    ["delivery_unavailable", "deliveryUnavailable", false, false],
  ] as const)("%s -> %s (to cart: %s, clear code: %s)", (issue, messageKey, toCart, clearPromo) => {
    expect(checkoutOutcome({ code: "CONFLICT", issue })).toEqual({
      messageKey,
      toCart,
      clearPromo,
    });
  });
  it("maps the error code when there is no issue, and never leaks anything for the rest", () => {
    expect(checkoutOutcome({ code: "RATE_LIMITED" }).messageKey).toBe("rateLimited");
    expect(checkoutOutcome({ code: "UNAVAILABLE" }).messageKey).toBe("unavailable");
    expect(checkoutOutcome({ code: "UNAUTHENTICATED" }).messageKey).toBe("signedOut");
    expect(checkoutOutcome({ code: "INTERNAL" }).messageKey).toBe("generic");
    expect(checkoutOutcome({ code: "CONFLICT", issue: "something_new" }).messageKey).toBe(
      "generic",
    );
    expect(checkoutOutcome(undefined).messageKey).toBe("generic");
  });
  it("never sends the shopper to the cart for a problem the cart cannot explain", () => {
    for (const code of ["RATE_LIMITED", "UNAVAILABLE", "INTERNAL", "UNAUTHENTICATED"])
      expect(checkoutOutcome({ code }).toCart).toBe(false);
  });
});

describe("card payment at checkout (M7a-2)", () => {
  const base = {
    addressId: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
    promoCode: null,
    expectedTotal: 1000,
    idempotencyKey: "abcdefgh12345678",
    acceptedTerms: true as const,
    locale: "en" as const,
  };
  it("defaults to Cash on Delivery and accepts CARD", () => {
    expect(placeOrderSchema.parse(base).paymentMethod).toBe("COD");
    expect(placeOrderSchema.parse({ ...base, paymentMethod: "CARD" }).paymentMethod).toBe("CARD");
  });
  it("refuses any other method", () => {
    expect(placeOrderSchema.safeParse({ ...base, paymentMethod: "PAYPAL" }).success).toBe(false);
  });
  it("shows card_unavailable on the page without leaving it", () => {
    const out = checkoutOutcome({ issue: "card_unavailable" });
    expect(out.messageKey).toBe("cardUnavailable");
    expect(out.toCart).toBe(false);
  });
});
