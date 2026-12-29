import { describe, expect, it } from "vitest";
import { isOwnImage, parseStoredCompare } from "./compare-storage";

const item = (slug: string, group = "cat:x", images: unknown = ["/uploads/a.svg"]) => ({
  slug,
  group,
  title: { en: slug, ar: slug },
  images,
});

describe("parseStoredCompare", () => {
  it("keeps well-formed items", () => {
    expect(parseStoredCompare([item("a"), item("b")]).map((i) => i.slug)).toEqual(["a", "b"]);
  });
  it("survives garbage without throwing", () => {
    expect(parseStoredCompare("x")).toEqual([]);
    expect(parseStoredCompare([null, 1, "a", {}, { slug: "a" }])).toEqual([]);
  });
  it("drops duplicates, invalid slugs and a second group", () => {
    const out = parseStoredCompare([
      item("a"),
      item("a"),
      item("Bad Slug"),
      item("c", "cat:other"),
      item("d"),
    ]);
    expect(out.map((i) => i.slug)).toEqual(["a", "d"]);
  });
  it("caps at four", () => {
    const out = parseStoredCompare(["a", "b", "c", "d", "e"].map((s) => item(s)));
    expect(out).toHaveLength(4);
  });
  it("drops an unsafe picture instead of keeping it, and keeps the rest", () => {
    const images = ["https://evil.example/x.png", "/uploads/b.webp", "javascript:alert(1)"];
    expect(parseStoredCompare([item("a", "cat:x", images)])[0]?.images).toEqual([
      "/uploads/b.webp",
    ]);
    expect(parseStoredCompare([item("a", "cat:x", "/uploads/b.webp")])[0]?.images).toEqual([]);
  });
  it("still reads a list saved when an item had one picture", () => {
    const { images: _images, ...old } = { ...item("a"), image: "/uploads/a.svg" };
    expect(parseStoredCompare([old])[0]?.images).toEqual(["/uploads/a.svg"]);
  });
});

describe("isOwnImage", () => {
  it("accepts paths on this site, and addresses under the picture storage", () => {
    const pictures = "https://pictures.example/public/shop";
    expect(isOwnImage("/uploads/seed/a.svg", "")).toBe(true);
    expect(isOwnImage(`${pictures}/products/a.webp`, pictures)).toBe(true);
    for (const bad of [
      "//evil.com/a.png",
      "https://x/a.png",
      `${pictures}.evil.com/a.png`,
      `${pictures}/../../other/a.png`,
      "/a/../b",
      "a.png",
      "/a\\b",
      "",
      5,
      null,
    ])
      expect(isOwnImage(bad, pictures)).toBe(false);
    expect(isOwnImage(`${pictures}/products/a.webp`, "")).toBe(false);
  });
});
