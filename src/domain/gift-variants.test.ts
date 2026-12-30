import { describe, expect, it } from "vitest";
import { giftAmount, giftChoices, type GiftVariant } from "./gift-variants";

const v = (region: string, amount: number, over: Partial<GiftVariant> = {}): GiftVariant => ({
  slug: `${region}-${amount}`,
  region,
  regionLabel: { en: region.toUpperCase(), ar: region },
  amount,
  currency: region === "eu" ? "EUR" : "USD",
  points: [],
  inStock: true,
  ...over,
});

describe("choices of a gift card", () => {
  const all = [v("us", 50), v("us", 10), v("us", 25), v("eu", 10), v("eu", 20, { inStock: false })];

  it("lists the regions once and the amounts of this region in order", () => {
    const c = giftChoices("us-25", all)!;
    expect(c.regions.map((r) => [r.region, r.current])).toEqual([
      ["eu", false],
      ["us", true],
    ]);
    expect(c.amounts.map((a) => [a.amount, a.current])).toEqual([
      [10, false],
      [25, true],
      [50, false],
    ]);
  });
  it("leads to the nearest amount of another region that can be bought", () => {
    expect(giftChoices("us-25", all)!.regions[0]!.slug).toBe("eu-10");
    expect(giftChoices("eu-20", all)!.regions[1]!.slug).toBe("us-25");
  });
  it("puts cards for every country first, and money before a game's own unit", () => {
    const more = [...all, v("global", 800, { currency: "Robux" }), v("global", 10)];
    const c = giftChoices("global-10", more)!;
    expect(c.regions.map((r) => r.region)).toEqual(["global", "eu", "us"]);
    expect(c.amounts.map((a) => a.currency)).toEqual(["USD", "Robux"]);
  });
  it("has nothing to choose for a single card", () => {
    expect(giftChoices("us-10", [v("us", 10)])).toBeNull();
    expect(giftChoices("gone", all)).toBeNull();
  });
});

it("writes money as on the card and points with their name", () => {
  expect(giftAmount(10, "USD", "ar")).toBe("$10");
  expect(giftAmount(2.5, "EUR", "en")).toBe("€2.50");
  expect(giftAmount(2050, "VP", "en")).toBe("2,050 VP");
});
