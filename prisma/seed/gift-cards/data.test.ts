import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_LOGOS } from "@/config/brand-logos";
import { redeemPage } from "@/config/gift-cards";
import { normalizeSku, SLUG_PATTERN } from "@/domain/catalog";
import { giftChoices } from "@/domain/gift-variants";
import { giftYield } from "@/domain/gift-yield";
import { parseSpecs } from "@/domain/specs";
import { giftBrands, giftCards, giftCategories, giftPicture, giftSpecs, robuxFor } from "./data";

describe("sample gift cards", () => {
  it("have an address, a number and a picture of their own", () => {
    expect(new Set(giftCards.map((c) => c.sku)).size).toBe(giftCards.length);
    expect(new Set(giftCards.map((c) => c.slug)).size).toBe(giftCards.length);
    for (const c of giftCards) {
      expect(normalizeSku(c.sku)).toBe(c.sku);
      expect(c.slug).toMatch(SLUG_PATTERN);
      expect(existsSync(join("prisma/seed/gift-cards/pictures", giftPicture(c))), c.sku).toBe(true);
      expect(c.priceEgp).toBeGreaterThan(c.costEgp);
      expect(c.title.ar).toContain(c.regionName.ar);
    }
  });
  it("fit the specifications of the category", () => {
    for (const c of giftCards)
      expect(
        parseSpecs(giftSpecs, {
          region: c.region,
          amount: c.amount,
          currency: c.currency,
          ...c.gives,
          works_for: [...c.family.worksFor],
        }).success,
        c.sku,
      ).toBe(true);
  });
  it("offer a choice of amounts for every brand, and name the page where its codes are redeemed", () => {
    for (const b of giftBrands) {
      const variants = giftCards
        .filter((c) => c.brand === b.slug)
        .map((c) => ({ ...c, regionLabel: c.regionName, points: [], inStock: true }));
      expect(giftChoices(variants[0]!.slug, variants)!.amounts.length).toBeGreaterThan(1);
      expect(BRAND_LOGOS[b.slug]).toBeTruthy();
      expect(redeemPage(b.name)).toMatch(/^https:\/\//);
      expect(giftCategories.some((c) => c.path === `gift-cards/${b.slug}`)).toBe(true);
    }
  });
  it("say what they give in the game, in the title and in their details", () => {
    const card = (sku: string) => giftCards.find((c) => c.sku === sku)!;
    expect(card("GC-VAL-EU-10").title.en).toBe("Valorant Gift Card €10 - 1,000 VP (Europe)");
    expect(card("GC-RIOT-EU-25").title.en).toContain("2,565 VP or 3,190 RP");
    expect(card("GC-LOL-US-25").title.ar).toContain("3,190 نقطة RP");
    expect(card("GC-RBX-GL-R800").title.en).toBe("Roblox Gift Card 800 Robux (Global)");
    for (const c of giftCards.filter((x) => /valorant|league|riot/.test(x.brand)))
      expect(
        Object.values(c.gives).every((n) => typeof n === "number" && n > 0),
        c.sku,
      ).toBe(true);
  });
  it("work out Robux from the bundles of the account's own money", () => {
    expect([10, 25, 50].map((n) => robuxFor(n, "USD"))).toEqual([1000, 2500, 5250]);
    expect([10, 25, 50].map((n) => robuxFor(n, "EUR"))).toEqual([770, 2000, 4000]);
    expect([10, 25].map((n) => robuxFor(n, "GBP"))).toEqual([1000, 2500]);
    const [ten] = giftCards.filter((c) => c.region === "global" && c.brand === "roblox");
    expect(giftYield(ten!.gives, giftSpecs).byRegion.map((r) => [r.region, r.amount])).toEqual([
      ["us", 1000],
      ["uk", 500],
      ["europe", 500],
    ]);
  });
  it("has no page for a card without a brand", () => {
    expect(redeemPage(null)).toBeNull();
    expect(redeemPage("Someone else")).toBeNull();
  });
});
