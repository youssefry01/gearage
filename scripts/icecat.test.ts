// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadSeedData } from "../prisma/seed/data";
import { ICECAT_PRODUCTS, icecatCredit, icecatUrl, mainPicture } from "./lib/icecat";

const pic = (over: Record<string, unknown> = {}) => ({
  Pic: "https://images.icecat.biz/img/gallery/a.jpg",
  IsMain: "Y",
  IsPrivate: "0",
  ...over,
});
const body = (...Gallery: unknown[]) => ({ data: { Gallery } });

describe("official pictures", () => {
  it("are listed only for products of the catalog, each with its own part number", () => {
    const skus = new Set(loadSeedData().products.map((p) => p.sku));
    for (const sku of Object.keys(ICECAT_PRODUCTS)) expect(skus.has(sku), sku).toBe(true);
    const codes = Object.values(ICECAT_PRODUCTS).map((x) => x.join("/"));
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("asks for one product with every character of its part number", () => {
    const url = new URL(icecatUrl("me", "Kingston", "KF432C16BBK2/16"));
    expect(url.origin).toBe("https://live.icecat.biz");
    expect(url.searchParams.get("ProductCode")).toBe("KF432C16BBK2/16");
  });

  it("takes the main picture that is open to everyone, from Icecat only", () => {
    expect(
      mainPicture(body(pic({ IsMain: "N", Pic: "https://images.icecat.biz/b.jpg" }), pic())),
    ).toBe("https://images.icecat.biz/img/gallery/a.jpg");
    for (const bad of [
      pic({ IsPrivate: "1" }),
      pic({ IsMain: "N" }),
      pic({ Pic: "http://images.icecat.biz/a.jpg" }),
      pic({ Pic: "https://images.icecat.biz.evil.example/a.jpg" }),
      pic({ Pic: "https://evilicecat.biz/a.jpg" }),
      null,
    ])
      expect(mainPicture(body(bad))).toBeNull();
    expect(mainPicture({ Message: "no such product" })).toBeNull();
  });

  it("carries the notice the licence asks for, within what a picture's credit may hold", () => {
    const c = icecatCredit(2026);
    expect(c.credit).toBe("Database Right data-sheet 2026 Icecat. All rights reserved.");
    expect(c.credit.length).toBeLessThanOrEqual(160);
    expect([c.sourceUrl, c.licenseUrl].every((u) => u.startsWith("https://"))).toBe(true);
  });
});
