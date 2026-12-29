import { routes } from "@/config/routes";
import { productHref } from "@/domain/catalog";
import { type CategoryNode, allCategoryPaths, categoryHref } from "@/domain/category-tree";
import { locales } from "@/i18n/locales";

/**
 * Locale-less paths of the fixed pages that search engines should list. Pages for one person (cart, account, sign-in),
 * search results (Deals is a view of them) and the comparison are left out. Categories and products come from the database.
 */
export const INDEXABLE_PATHS: readonly string[] = [
  "",
  ...(
    [
      "builder",
      "about",
      "contact",
      "branches",
      "faq",
      "shipping",
      "returns",
      "warranty",
      "terms",
      "privacy",
      "cookies",
    ] as const
  ).map((key) => routes[key]),
];

/** Locale-less URL paths of the category listing pages (clean URLs only: filtered and sorted URLs are noindex, ADR 0016). */
export const categorySitemapPaths = (tree: readonly CategoryNode[]): string[] =>
  allCategoryPaths(tree).map(categoryHref);

/** A page to list: its locale-less path, and what is known about it. */
export type SitemapPage = { path: string; lastModified?: Date; images?: string[] };
export type SitemapProduct = { slug: string; updatedAt: Date; images: string[] };

/** Product and bundle pages, with their photos (search engines ignore drawings) and when they last changed. */
export const productSitemapPages = (products: readonly SitemapProduct[]): SitemapPage[] =>
  products.map((p) => ({
    path: productHref(p.slug),
    lastModified: p.updatedAt,
    images: p.images.filter((url) => !url.endsWith(".svg")),
  }));

export type SitemapEntry = {
  url: string;
  lastModified?: Date;
  images?: string[];
  alternates: { languages: Record<string, string> };
};

/** One entry per locale and path, each carrying hreflang alternates for every locale. */
export function buildSitemapEntries(
  origin: string,
  pages: readonly SitemapPage[] = INDEXABLE_PATHS.map((path) => ({ path })),
): SitemapEntry[] {
  const base = origin.replace(/\/+$/, "");
  return pages.flatMap(({ path, lastModified, images = [] }) =>
    locales.map((locale) => ({
      url: `${base}/${locale}${path}`,
      ...(lastModified ? { lastModified } : {}),
      ...(images.length > 0 ? { images: images.map((i) => new URL(i, `${base}/`).href) } : {}),
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${path}`])) },
    })),
  );
}
