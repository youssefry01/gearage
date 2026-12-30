import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND_LOGOS } from "@/config/brand-logos";
import { redeemPage } from "@/config/gift-cards";
import { normalizeSku, SLUG_PATTERN } from "@/domain/catalog";
import { giftChoices } from "@/domain/gift-variants";
import { parseSpecs } from "@/domain/specs";
import { giftBrands, giftCards, giftCategories, giftPicture, giftSpecs } from "./data";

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
          works_for: [...c.family.worksFor],
        }).success,
        c.sku,
      ).toBe(true);
  });
  it("offer a choice of amounts for every brand, and name the page where its codes are redeemed", () => {
    for (const b of giftBrands) {
      const variants = giftCards
        .filter((c) => c.brand === b.slug)
        .map((c) => ({ ...c, regionLabel: c.regionName, inStock: true }));
      expect(giftChoices(variants[0]!.slug, variants)!.amounts.length).toBeGreaterThan(1);
      expect(BRAND_LOGOS[b.slug]).toBeTruthy();
      expect(redeemPage(b.name)).toMatch(/^https:\/\//);
      expect(giftCategories.some((c) => c.path === `gift-cards/${b.slug}`)).toBe(true);
    }
  });
  it("has no page for a card without a brand", () => {
    expect(redeemPage(null)).toBeNull();
    expect(redeemPage("Someone else")).toBeNull();
  });
});
