import { describe, expect, it } from "vitest";
import { DIRECT, OTHER_PAGES, pageKey, visitSource } from "./traffic";

describe("where a visit comes from", () => {
  const from = (host: string | null) => visitSource(host, "shop.example");
  it("knows the big sites by every address they use", () => {
    expect(["www.google.com", "google.com.eg", "news.google.de"].map(from)).toEqual(
      Array(3).fill("google"),
    );
    expect(["l.facebook.com", "m.facebook.com", "fb.me"].map(from)).toEqual(
      Array(3).fill("facebook"),
    );
    expect(["t.co", "x.com", "lnkd.in", "youtu.be"].map(from)).toEqual([
      "x",
      "x",
      "linkedin",
      "youtube",
    ]);
  });
  it("does not take a look-alike for them, and keeps other sites by name", () => {
    expect(from("notgoogle.com")).toBe("notgoogle.com");
    expect(from("google.com.evil.example")).toBe("google.com.evil.example");
    expect(from("www.Blog.example")).toBe("blog.example");
  });
  it("counts no address, our own and nonsense as direct", () => {
    for (const host of [null, "", "shop.example", "www.shop.example", "<script>", "a b.com", "x"])
      expect(from(host)).toBe(DIRECT);
    expect(from(`${"a".repeat(120)}.com`)).toBe(DIRECT);
  });
});

describe("which page is counted", () => {
  const known = new Set(["/", "/p/rtx-4060", "/cart"]);
  it("takes the store's own pages and nothing else", () => {
    expect(["", "/", "/p/rtx-4060", "/cart"].map((p) => pageKey(p, known))).toEqual([
      "/",
      "/",
      "/p/rtx-4060",
      "/cart",
    ]);
    expect(pageKey("/p/made-up", known)).toBe(OTHER_PAGES);
  });
  it("never keeps which order or address someone opened", () => {
    expect(pageKey("/account/orders/0193-secret", known)).toBe("/account");
    expect(pageKey("/checkout/confirmation/0193-secret", known)).toBe("/checkout");
    expect(pageKey("/accounting", known)).toBe(OTHER_PAGES);
  });
});
