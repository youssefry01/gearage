import { describe, expect, it } from "vitest";
import { productFeed, type FeedItem } from "./product-feed";

const item: FeedItem = {
  sku: "GPU-1",
  title: 'RTX <4060> & "friends"',
  description: "Quiet\u0007 card",
  url: "https://s.example/en/p/x",
  image: "https://s.example/x.webp",
  price: 1_499_950,
  compareAtPrice: 1_600_000,
  inStock: true,
  condition: "new",
  brand: "ASUS",
  mpn: "DUAL-4060",
  category: "Components > Graphics cards",
  isBundle: false,
};
const store = { name: "Store", url: "https://s.example", description: "Parts" };

describe("the product feed", () => {
  it("escapes text, writes prices in pounds and marks a reduction", () => {
    const out = productFeed(store, [item]);
    expect(out).toContain("<title>RTX &lt;4060&gt; &amp; &quot;friends&quot;</title>");
    expect(out).toContain(
      "<g:price>16000.00 EGP</g:price><g:sale_price>14999.50 EGP</g:sale_price>",
    );
    expect(out).toContain("<description>Quiet card</description>");
    expect(out).not.toContain("identifier_exists");
  });
  it("says so when a product has no maker's number, and is valid XML", () => {
    const out = productFeed(store, [{ ...item, mpn: null, compareAtPrice: null, inStock: false }]);
    expect(out).toContain("<g:identifier_exists>no</g:identifier_exists>");
    expect(out).toContain("<g:availability>out_of_stock</g:availability>");
    expect(out).not.toContain("sale_price");
    const doc = new DOMParser().parseFromString(out, "application/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.querySelectorAll("item")).toHaveLength(1);
  });
});
