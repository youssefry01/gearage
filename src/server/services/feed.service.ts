import { textIn } from "@/i18n/text";
import { localized, brand, storeName } from "@/config/brand";
import { productHref } from "@/domain/catalog";
import { plainText } from "@/domain/text-blocks";
import type { Locale } from "@/i18n/locales";
import { productFeed } from "@/lib/product-feed";
import { siteUrl } from "@/lib/site-url";
import {
  fetchCompareRows,
  fetchPublicProductSlugs,
} from "@/server/repositories/product.repository";
import { publicImageUrl } from "@/server/storage/public-url";
import { getCategory } from "./category.service";

/** Every public product with a photo, for shopping sites. Drawings (SVG) are not accepted there, so those are left out. */
export async function buildProductFeed(locale: Locale): Promise<string> {
  const origin = siteUrl().origin;
  const rows = (await fetchCompareRows(await fetchPublicProductSlugs())).filter(
    (r) => r.imageKey && !r.imageKey.endsWith(".svg"),
  );
  const names = new Map<string, string>();
  for (const path of new Set(rows.map((r) => r.categoryPath))) {
    const chain = (await getCategory(path.split("/")))?.chain ?? [];
    names.set(path, chain.map((c) => textIn(c.name, locale)).join(" > "));
  }
  const pick = (en: string | null, ar: string | null) => textIn({ en, ar }, locale);
  return productFeed(
    {
      name: storeName(locale),
      url: `${origin}/${locale}`,
      description: localized(brand.seo.description, locale),
    },
    rows.map((r) => {
      const title = pick(r.titleEn, r.titleAr);
      return {
        sku: r.sku,
        title,
        description:
          pick(r.shortDescriptionEn, r.shortDescriptionAr) ||
          plainText(pick(r.descriptionEn, r.descriptionAr)) ||
          title,
        url: `${origin}/${locale}${productHref(r.slug)}`,
        image: new URL(publicImageUrl(r.imageKey!), origin).href,
        price: r.effectivePrice,
        compareAtPrice: r.compareAtPrice,
        inStock: r.available === null || r.available > 0,
        condition: r.condition === "REFURBISHED" ? "refurbished" : "new",
        brand: pick(r.brandNameEn, r.brandNameAr) || null,
        mpn: r.mpn,
        category: names.get(r.categoryPath) ?? "",
        isBundle: r.type === "BUNDLE",
      };
    }),
  );
}
