import {
  analyzeBuild,
  roleOfCategoryPath,
  type BuildPart,
  type CompatibilityReport,
} from "@/domain/compatibility";
import { isValidSlug } from "@/domain/catalog";
import { compareGroup } from "@/domain/compare";
import type { GiftVariant } from "@/domain/gift-variants";
import { BY_REGION_KEY, giftYield, type GiftYield } from "@/domain/gift-yield";
import { cardSavings, parseListingParams } from "@/domain/listing";
import {
  buildSpecRows,
  partAvailability,
  summarizeBuild,
  type Bilingual,
  type BuildSummary,
  type PartAvailability,
  type SpecRow,
} from "@/domain/product-page";
import { productTopics, type ProductTopic } from "@/domain/product-topics";
import { parseVideoEmbed, type VideoEmbed } from "@/domain/embed";
import type { SpecDef } from "@/domain/specs";
import { quoteBundle, type BundlePricing, type BundleQuote } from "@/domain/pricing";
import { sharedByProduct } from "@/server/cache/shared";
import { queryListing } from "@/server/repositories/listing.repository";
import {
  fetchBundleParts,
  fetchGiftCardsOfBrand,
  fetchBundlePricing,
  fetchProductBySlug,
  fetchProductMedia,
  fetchSitemapProducts,
  type BundlePartRow,
  type ProductRow,
  findRenamedSlug,
} from "@/server/repositories/product.repository";
import { publicImageUrl } from "@/server/storage/public-url";
import {
  getCategory,
  getSpecDefinitions,
  getSpecOwnerResolver,
  type SpecOwnerResolver,
} from "./category.service";
import { getGiftSettings } from "./store-settings.service";
import { toCardData, type ProductCardData } from "./listing.service";
import { getTopicCounts } from "./topic-counts.service";

export type { ProductCardData };

/** Both languages, or null when neither exists; a language that is missing falls back to the other one. */
export function bilingual(en: string | null, ar: string | null): Bilingual | null {
  const e = en?.trim() || null;
  const a = ar?.trim() || null;
  if (!e && !a) return null;
  return { en: e ?? (a as string), ar: a ?? (e as string) };
}

/** Who made a photo that is not the store's own. Shown wherever the picture is shown large. */
export type ImageCredit = {
  name: string;
  sourceUrl: string | null;
  license: string | null;
  licenseUrl: string | null;
};
export type PageImage = {
  url: string;
  alt: Bilingual;
  isSvg: boolean;
  /** `cover`: a scene that may fill a square; `wide`: a scene in another shape. Everything else keeps space around it. */
  scene?: "cover" | "wide" | null;
  credit?: ImageCredit | null;
};

export type ShowcaseView =
  | {
      id: string;
      type: "IMAGE";
      image: PageImage | null;
      caption: Bilingual | null;
      credit: string | null;
    }
  | {
      id: string;
      type: "IMAGE_TEXT";
      image: PageImage | null;
      title: Bilingual | null;
      body: Bilingual | null;
      caption: Bilingual | null;
      credit: string | null;
    }
  | { id: string; type: "FEATURE"; title: Bilingual | null; body: Bilingual | null }
  | {
      id: string;
      type: "VIDEO";
      /** null = the stored URL is not on the allow-list; the block is not rendered. */
      embed: VideoEmbed | null;
      caption: Bilingual | null;
      credit: string | null;
    };

export type BundlePartView = {
  componentId: string;
  quantity: number;
  slug: string;
  sku: string;
  title: Bilingual;
  brand: Bilingual | null;
  linkable: boolean;
  unitPrice: number;
  lineTotal: number;
  image: PageImage | null;
  categoryPath: string;
  availability: PartAvailability;
  available: number;
};

export type ProductPage = {
  id: string;
  type: ProductRow["type"];
  slug: string;
  sku: string;
  mpn: string | null;
  modelName: string | null;
  title: Bilingual;
  shortDescription: Bilingual | null;
  description: Bilingual | null;
  seoTitle: Bilingual | null;
  seoDescription: Bilingual | null;
  brand: { slug: string; name: Bilingual } | null;
  condition: ProductRow["condition"];
  warrantyMonths: number;
  price: number;
  compareAtPrice: number | null;
  /** What the parts cost separately (bundles). */
  listTotal: number;
  /** Savings vs the compare-at price (parts) or vs the parts total (bundles), as the cards compute them. */
  savings: ReturnType<typeof cardSavings>;
  available: number | null;
  ordersPaused: boolean;
  lowStockThreshold: number;
  /** Published reviews and the sum of their stars; the average is sum / count (domain/review). */
  reviewCount: number;
  ratingSum: number;
  categoryPath: string;
  /** What the product may be compared with ("bundle", or its spec family); null = cannot be compared. */
  compareGroup: string | null;
  /** Category trail for breadcrumbs; empty when the category tree has no entry (stale cache). */
  trail: { slug: string; path: string; name: Bilingual }[];
  images: PageImage[];
  showcase: ShowcaseView[];
  /** Links to products that share a key specification or a tag. */
  topics: ProductTopic[];
  specRows: SpecRow[];
  facts: {
    weightGrams: number | null;
    lengthMm: number | null;
    widthMm: number | null;
    heightMm: number | null;
  };
  bundle: {
    parts: BundlePartView[];
    quote: BundleQuote;
    compatibility: CompatibilityReport;
    summary: BuildSummary;
  } | null;
  /** Gift cards: every region and amount of the same brand, and the owner's terms for codes per language (ADR 0059). */
  gift: { variants: GiftVariant[]; gives: GiftYield; terms: Record<string, string> } | null;
  /** Bundles that include this part (physical products only). */
  includedIn: ProductCardData[];
  related: ProductCardData[];
};

/** Cutting this little off a scene to make it square costs nothing worth seeing. */
const isNearlySquare = (width: number | null, height: number | null) =>
  width !== null && height !== null && width / height > 0.85 && width / height < 1.18;

export const toImage = (
  key: string,
  en: string | null,
  ar: string | null,
  fallback: Bilingual,
): PageImage => ({
  url: publicImageUrl(key),
  alt: bilingual(en, ar) ?? fallback,
  isSvg: key.toLowerCase().endsWith(".svg"),
});

function toPartView(r: BundlePartRow): BundlePartView {
  const title = { en: r.titleEn, ar: r.titleAr };
  return {
    componentId: r.componentId,
    quantity: r.quantity,
    slug: r.slug,
    sku: r.sku,
    title,
    brand: r.brandNameEn ? { en: r.brandNameEn, ar: r.brandNameAr ?? r.brandNameEn } : null,
    linkable: r.linkable,
    unitPrice: r.price,
    lineTotal: r.price * r.quantity,
    image: r.imageKey ? toImage(r.imageKey, r.imageAltEn, r.imageAltAr, title) : null,
    categoryPath: r.categoryPath,
    availability: partAvailability(r),
    available: r.available,
  };
}

function toPricing(b: NonNullable<Awaited<ReturnType<typeof fetchBundlePricing>>>): BundlePricing {
  if (b.bundlePricingMode === "DISCOUNT_PERCENT")
    return { mode: "DISCOUNT_PERCENT", bps: b.bundleDiscountBps ?? 0 };
  if (b.bundlePricingMode === "DISCOUNT_FIXED")
    return { mode: "DISCOUNT_FIXED", amount: b.bundleDiscountAmount ?? 0 };
  return { mode: "FIXED", price: b.price ?? 0 };
}

/** A card whose region or amount is missing or unknown is left out of the choices; its own page still works. */
function toGiftVariants(
  rows: readonly { slug: string; specs: Record<string, unknown>; available: number | null }[],
  defs: readonly SpecDef[],
): GiftVariant[] {
  const regions = defs.find((d) => d.key === "region")?.options ?? [];
  return rows.flatMap((r) => {
    const region = regions.find((o) => o.value === r.specs.region);
    const { amount, currency } = r.specs;
    return region && typeof amount === "number" && typeof currency === "string"
      ? [
          {
            slug: r.slug,
            region: region.value,
            regionLabel: { en: region.labelEn, ar: region.labelAr },
            amount,
            currency,
            points: giftYield(r.specs, defs).points,
            inStock: (r.available ?? 0) > 0,
          },
        ]
      : [];
  });
}

const RELATED_LIMIT = 4;

/** Same category first (most viewed, in stock first), then the parent category fills the row. Never the product itself. */
async function fetchRelated(
  categoryPath: string,
  excludeProductId: string,
  owner: SpecOwnerResolver,
): Promise<ProductCardData[]> {
  const filters = parseListingParams({});
  const ask = async (path: string, pageSize: number) =>
    (
      await queryListing({
        categoryPath: path,
        filters,
        specDefs: [],
        pageSize,
        withFacets: false,
        excludeProductId,
      })
    ).rows;
  const own = await ask(categoryPath, RELATED_LIMIT);
  if (own.length >= RELATED_LIMIT || !categoryPath.includes("/"))
    return own.map((r) => toCardData(r, owner));
  const parent = categoryPath.slice(0, categoryPath.lastIndexOf("/"));
  const wider = await ask(parent, RELATED_LIMIT * 3);
  const seen = new Set(own.map((r) => r.id));
  const merged = [...own, ...wider.filter((r) => !seen.has(r.id))].slice(0, RELATED_LIMIT);
  return merged.map((r) => toCardData(r, owner));
}

/**
 * Everything a product or bundle page needs. null = there is no visible product with this slug (draft, archived,
 * deleted, inactive category or brand, or never existed): the route answers 404.
 *
 * Statements: product row (1), media (3, parallel), spec definitions (cached), then for a bundle its parts (1) and
 * pricing (1), for a part its bundles (2), plus related products (2 to 4) and the counts of its category (cached). All bounded; none per component.
 * The answer is kept in the shared cache (ADR 0058); "no such product" is not, so made-up addresses cannot fill it.
 */
export async function getProductPage(slug: string): Promise<ProductPage | null> {
  if (!process.env.DATABASE_URL || !isValidSlug(slug)) return null;
  try {
    return await sharedPage(slug);
  } catch (error) {
    if (error instanceof Error && error.message === NO_PRODUCT) return null;
    throw error;
  }
}
const NO_PRODUCT = "no such product";
const sharedPage = sharedByProduct("product-page", readProductPage);

async function readProductPage(slug: string): Promise<ProductPage> {
  const row = await fetchProductBySlug(slug);
  if (!row) throw new Error(NO_PRODUCT);

  const title = { en: row.titleEn, ar: row.titleAr };
  const isBundle = row.type === "BUNDLE";
  const owner = await getSpecOwnerResolver();
  const [media, specDefs, found, partRows, pricing, includedIn, related, counts] =
    await Promise.all([
      fetchProductMedia(row.id),
      getSpecDefinitions(row.categoryPath),
      getCategory(row.categoryPath.split("/")),
      isBundle ? fetchBundleParts(row.id) : Promise.resolve([]),
      isBundle ? fetchBundlePricing(row.id) : Promise.resolve(null),
      isBundle
        ? Promise.resolve([])
        : queryListing({
            filters: parseListingParams({}),
            specDefs: [],
            pageSize: 6,
            withFacets: false,
            componentId: row.id,
          }).then((r) => r.rows.map((x) => toCardData(x, owner))),
      fetchRelated(row.categoryPath, row.id, owner),
      // The category its specifications belong to (all graphics cards, not one brand of them), and the department.
      Promise.all(
        [...new Set([owner(row.categoryPath), row.categoryPath.split("/")[0]!])].map(
          getTopicCounts,
        ),
      ),
    ]);

  const parts = partRows.map(toPartView);
  const gift =
    row.type === "GIFT_CARD"
      ? {
          variants: row.brandSlug
            ? toGiftVariants(await fetchGiftCardsOfBrand(row.brandSlug), specDefs)
            : [],
          gives: giftYield(row.specs, specDefs),
          terms: (await getGiftSettings()).terms,
        }
      : null;
  let bundle: ProductPage["bundle"] = null;
  if (isBundle && pricing) {
    const quote = quoteBundle(
      toPricing(pricing),
      partRows.map((r) => ({ productId: r.componentId, quantity: r.quantity, unitPrice: r.price })),
    );
    const buildParts: BuildPart[] = partRows.flatMap((r) => {
      const role = roleOfCategoryPath(r.categoryPath);
      return role ? [{ role, quantity: r.quantity, specs: r.specs }] : [];
    });
    bundle = {
      parts,
      quote,
      compatibility: analyzeBuild(buildParts),
      summary: summarizeBuild(buildParts),
    };
  }

  return {
    id: row.id,
    type: row.type,
    slug: row.slug,
    sku: row.sku,
    mpn: row.mpn,
    modelName: row.modelName,
    title,
    shortDescription: bilingual(row.shortDescriptionEn, row.shortDescriptionAr),
    description: bilingual(row.descriptionEn, row.descriptionAr),
    seoTitle: bilingual(row.seoTitleEn, row.seoTitleAr),
    seoDescription: bilingual(row.seoDescriptionEn, row.seoDescriptionAr),
    brand: row.brandSlug
      ? {
          slug: row.brandSlug,
          name: {
            en: row.brandNameEn ?? row.brandSlug,
            ar: row.brandNameAr ?? row.brandNameEn ?? row.brandSlug,
          },
        }
      : null,
    condition: row.condition,
    warrantyMonths: row.warrantyMonths,
    price: row.effectivePrice,
    compareAtPrice: row.compareAtPrice,
    listTotal: row.listTotal,
    savings: cardSavings({
      type: row.type,
      effectivePrice: row.effectivePrice,
      listTotal: row.listTotal,
      compareAtPrice: row.compareAtPrice,
    }),
    available: row.available,
    ordersPaused: row.ordersPaused,
    lowStockThreshold: row.lowStockThreshold,
    reviewCount: row.reviewCount,
    ratingSum: row.ratingSum,
    categoryPath: row.categoryPath,
    compareGroup: compareGroup(row.type, owner(row.categoryPath)),
    trail: (found?.chain ?? []).map((n) => ({
      slug: n.slug,
      path: n.path,
      name: { en: n.name.en, ar: n.name.ar },
    })),
    images: media.images.map((i) => ({
      ...toImage(i.storageKey, i.altEn, i.altAr, title),
      scene: i.fillsFrame ? (isNearlySquare(i.width, i.height) ? "cover" : "wide") : null,
      credit: i.credit
        ? {
            name: i.credit,
            sourceUrl: i.sourceUrl,
            license: i.license,
            licenseUrl: i.licenseUrl,
          }
        : null,
    })),
    showcase: media.showcase.map((b): ShowcaseView => {
      const image = b.imageKey ? toImage(b.imageKey, b.imageAltEn, b.imageAltAr, title) : null;
      const caption = bilingual(b.captionEn, b.captionAr);
      const heading = bilingual(b.titleEn, b.titleAr);
      const body = bilingual(b.bodyEn, b.bodyAr);
      switch (b.type) {
        case "IMAGE":
          return { id: b.id, type: "IMAGE", image, caption, credit: b.credit };
        case "IMAGE_TEXT":
          return {
            id: b.id,
            type: "IMAGE_TEXT",
            image,
            title: heading,
            body,
            caption,
            credit: b.credit,
          };
        case "FEATURE":
          return { id: b.id, type: "FEATURE", title: heading, body };
        case "VIDEO":
          return {
            id: b.id,
            type: "VIDEO",
            embed: parseVideoEmbed(b.videoUrl),
            caption,
            credit: b.credit,
          };
      }
    }),
    topics: productTopics({
      defs: specDefs,
      specs: row.specs,
      tags: media.tags.map((t) => ({ slug: t.slug, name: { en: t.nameEn, ar: t.nameAr } })),
      counts,
    }),
    specRows: isBundle
      ? []
      : buildSpecRows(
          // Shown as a table of its own next to the price.
          specDefs.filter((d) => d.key !== BY_REGION_KEY),
          row.specs,
        ),
    facts: {
      weightGrams: row.weightGrams,
      lengthMm: row.lengthMm,
      widthMm: row.widthMm,
      heightMm: row.heightMm,
    },
    gift,
    bundle,
    includedIn,
    related,
  };
}

/** Every product a shopper can see, for the sitemap. */
export async function listSitemapProducts() {
  if (!process.env.DATABASE_URL) return [];
  const rows = await fetchSitemapProducts();
  return rows.map(({ keys, ...p }) => ({ ...p, images: keys.map((key) => publicImageUrl(key)) }));
}

/** Where a renamed product lives now, or null. */
export const getRenamedSlug = (slug: string) => findRenamedSlug(slug);
