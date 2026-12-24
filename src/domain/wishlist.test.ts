import { describe, expect, it } from "vitest";
import {
  ALERT_BATCH_INTERVAL_MS,
  EMPTY_SAVED,
  MAX_STOCK_ALERTS,
  MAX_WISHLIST,
  WISHLIST_PAGE_SIZE,
  batchDue,
  parseSavedState,
  stockAlertToggleSchema,
  wishlistPageCount,
  wishlistToggleSchema,
} from "./wishlist";

const id = "0192b7e0-7a52-7a3e-9d0f-3b1c2d4e5f60";

describe("limits", () => {
  it("are the decided numbers", () => {
    expect(MAX_WISHLIST).toBe(200);
    expect(MAX_STOCK_ALERTS).toBe(50);
    expect(ALERT_BATCH_INTERVAL_MS).toBe(24 * 3_600_000);
  });
});

describe("wishlistToggleSchema", () => {
  it("takes a product uuid and an explicit on/off, nothing else needed", () => {
    expect(wishlistToggleSchema.safeParse({ productId: id, on: true }).success).toBe(true);
    expect(wishlistToggleSchema.safeParse({ productId: id, on: false }).success).toBe(true);
  });
  it("refuses a slug, a missing choice and a non-boolean", () => {
    expect(wishlistToggleSchema.safeParse({ productId: "gpu-1", on: true }).success).toBe(false);
    expect(wishlistToggleSchema.safeParse({ productId: id }).success).toBe(false);
    expect(wishlistToggleSchema.safeParse({ productId: id, on: "yes" }).success).toBe(false);
  });
  it("does not let a client pick the owner", () => {
    const parsed = wishlistToggleSchema.parse({ productId: id, on: true, userId: "someone-else" });
    expect(parsed).toEqual({ productId: id, on: true });
  });
});

describe("stockAlertToggleSchema", () => {
  it("accepts only the shop's languages", () => {
    expect(
      stockAlertToggleSchema.safeParse({ productId: id, on: true, locale: "ar" }).success,
    ).toBe(true);
    expect(
      stockAlertToggleSchema.safeParse({ productId: id, on: true, locale: "fr" }).success,
    ).toBe(false);
    expect(stockAlertToggleSchema.safeParse({ productId: id, on: true }).success).toBe(false);
  });
});

describe("batchDue (at most one batch a day per product)", () => {
  const sent = new Date("2026-12-18T10:00:00Z");
  it("is due when nothing was ever sent", () => {
    expect(batchDue(null, sent)).toBe(true);
  });
  it("is not due inside the window, and is due exactly when it ends", () => {
    expect(batchDue(sent, new Date(sent.getTime() + ALERT_BATCH_INTERVAL_MS - 1))).toBe(false);
    expect(batchDue(sent, new Date(sent.getTime() + ALERT_BATCH_INTERVAL_MS))).toBe(true);
  });
});

describe("wishlistPageCount", () => {
  it("is at least one page, and rounds up", () => {
    expect(wishlistPageCount(0)).toBe(1);
    expect(wishlistPageCount(WISHLIST_PAGE_SIZE)).toBe(1);
    expect(wishlistPageCount(WISHLIST_PAGE_SIZE + 1)).toBe(2);
    expect(wishlistPageCount(MAX_WISHLIST)).toBe(Math.ceil(MAX_WISHLIST / WISHLIST_PAGE_SIZE));
  });
});

describe("parseSavedState", () => {
  it("accepts the server's shape", () => {
    expect(parseSavedState({ signedIn: true, wishlist: [id], alerts: [] })).toEqual({
      signedIn: true,
      wishlist: [id],
      alerts: [],
    });
    expect(parseSavedState(EMPTY_SAVED)).toEqual(EMPTY_SAVED);
  });
  it("refuses anything else, so a bad answer never marks a heart", () => {
    expect(parseSavedState(null)).toBeNull();
    expect(parseSavedState({ signedIn: true, wishlist: ["not-a-uuid"], alerts: [] })).toBeNull();
    expect(parseSavedState({ signedIn: true, wishlist: [] })).toBeNull();
    expect(
      parseSavedState({ signedIn: true, wishlist: Array(MAX_WISHLIST + 1).fill(id), alerts: [] }),
    ).toBeNull();
  });
});
