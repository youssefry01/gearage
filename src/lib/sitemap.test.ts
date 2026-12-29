import { describe, expect, it } from "vitest";
import { routes } from "@/config/routes";
import { locales } from "@/i18n/locales";
import type { CategoryNode } from "@/domain/category-tree";
import {
  buildSitemapEntries,
  categorySitemapPaths,
  INDEXABLE_PATHS,
  productSitemapPages,
} from "./sitemap";

describe("sitemap", () => {
  const entries = buildSitemapEntries("https://shop.example/");

  it("lists every locale of every indexable page, with hreflang alternates", () => {
    expect(entries.map((e) => e.url)).toEqual(
      INDEXABLE_PATHS.flatMap((p) => locales.map((l) => `https://shop.example/${l}${p}`)),
    );
    for (const e of entries) {
      expect(Object.keys(e.alternates.languages).sort()).toEqual([...locales].sort());
    }
  });

  it("leaves out pages for one person and search results", () => {
    for (const key of [
      "deals",
      "search",
      "cart",
      "wishlist",
      "account",
      "login",
      "compare",
      "status",
    ] as const)
      expect(INDEXABLE_PATHS).not.toContain(routes[key]);
  });

  it("lists clean category URLs from the database tree, in every locale, and nothing with a query string", () => {
    const node = (path: string, children: CategoryNode[] = []): CategoryNode => ({
      id: path,
      slug: path.split("/").at(-1) ?? path,
      path,
      depth: path.split("/").length,
      name: { en: path, ar: path },
      description: { en: null, ar: null },
      seoTitle: { en: null, ar: null },
      seoDescription: { en: null, ar: null },
      imageKey: null,
      productCount: 1,
      children,
    });
    const tree = [node("components", [node("components/cpus")]), node("monitors")];
    const paths = categorySitemapPaths(tree);
    expect(paths).toEqual(["/c/components", "/c/components/cpus", "/c/monitors"]);
    const pages = paths.map((path) => ({ path }));
    const urls = buildSitemapEntries("https://shop.example", pages).map((e) => e.url);
    expect(urls).toHaveLength(paths.length * locales.length);
    expect(urls.every((u) => !u.includes("?"))).toBe(true);
    expect(urls).toContain("https://shop.example/ar/c/components/cpus");
  });

  it("tells when a product changed and where its photos are, without drawings", () => {
    const updatedAt = new Date("2026-12-29T10:00:00Z");
    const images = ["/uploads/a.webp", "https://pictures.example/b.webp", "/uploads/c.svg"];
    const pages = productSitemapPages([
      { slug: "a", updatedAt, images },
      { slug: "b", updatedAt, images: ["/uploads/c.svg"] },
    ]);
    const [first, , , last] = buildSitemapEntries("https://shop.example", pages);
    expect(first).toMatchObject({
      lastModified: updatedAt,
      images: ["https://shop.example/uploads/a.webp", "https://pictures.example/b.webp"],
    });
    expect(last).not.toHaveProperty("images");
  });

  it("tolerates a trailing slash on the origin", () => {
    expect(buildSitemapEntries("https://a.example///")[0]?.url).toBe(
      `https://a.example/${locales[0]}`,
    );
  });
});
