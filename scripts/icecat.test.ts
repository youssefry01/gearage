// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadSeedData } from "../prisma/seed/data";
import { ICECAT_PRODUCTS, icecatCredit, icecatUrl, openPictures } from "./lib/icecat";

const pic = (over: Record<string, unknown> = {}) => ({
  ID: "1",
  Pic: "https://images.icecat.biz/img/gallery/a.jpg",
  IsMain: "Y",
  IsPrivate: "0",
  ...over,
});
const body = (...Gallery: unknown[]) => ({ data: { Gallery } });
const urls = (answer: unknown) => openPictures(answer).gallery.map((p) => p.url);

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

  it("puts the main picture first and leaves out what is reserved, foreign or not wanted", () => {
    const at = (name: string) => `https://images.icecat.biz/${name}.jpg`;
    expect(
      urls(
        body(
          pic({ ID: 2, IsMain: "N", Pic: at("b") }),
          pic({ ID: 1, Pic: at("a") }),
          pic({ ID: 3, IsMain: "N", Pic: at("c"), IsPrivate: 1 }),
          pic({ ID: "104400248", IsMain: "N", Pic: at("bottle") }),
          pic({ ID: 4, IsMain: "N", Pic: at("print-file"), Size: "26575205" }),
          pic({ ID: 5, IsMain: "N", Pic: "https://images.icecat.biz.evil.example/a.jpg" }),
          null,
        ),
      ),
    ).toEqual([at("a"), at("b")]);
  });

  it("offers nothing without an open main picture from Icecat itself", () => {
    for (const bad of [
      pic({ IsPrivate: "1" }),
      pic({ IsMain: "N" }),
      pic({ Pic: "http://images.icecat.biz/a.jpg" }),
      pic({ Pic: "https://images.icecat.biz.evil.example/a.jpg" }),
      pic({ Pic: "https://evilicecat.biz/a.jpg" }),
      null,
    ])
      expect(urls(body(bad))).toEqual([]);
    expect(openPictures({ Message: "no such product" })).toEqual({ gallery: [], banners: [] });
  });

  it("stops at as many as the product editor allows", () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      pic({ ID: i, IsMain: i === 7 ? "Y" : "N", Pic: `https://images.icecat.biz/${i}.jpg` }),
    );
    expect(urls(body(...many))).toHaveLength(12);
    expect(urls(body(...many))[0]).toMatch(/\/7\.jpg$/);
  });

  it("reads the pictures of single features, when a brand opened them", () => {
    const reason = { ReasonToBuyID: "9", HighPic: "https://images.icecat.biz/f.jpg" };
    const { banners } = openPictures({
      data: { Gallery: [], ReasonsToBuy: [reason, { ...reason, IsPrivate: "1" }] },
    });
    expect(banners).toEqual([{ id: "9", url: "https://images.icecat.biz/f.jpg" }]);
  });

  it("carries the notice the licence asks for, within what a picture's credit may hold", () => {
    const c = icecatCredit(2026);
    expect(c.credit).toBe("Database Right data-sheet 2026 Icecat. All rights reserved.");
    expect(c.credit.length).toBeLessThanOrEqual(160);
    expect([c.sourceUrl, c.licenseUrl].every((u) => u.startsWith("https://"))).toBe(true);
  });
});
