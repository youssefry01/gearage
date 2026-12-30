import { z } from "zod";
import { optionalPounds, optionalText, requiredText } from "./admin-input";
import { isValidGtin, normalizeSku, PRODUCT_STATUSES, SLUG_PATTERN } from "./catalog";
import { parseVideoEmbed } from "./embed";
import type { SpecDef } from "./specs";

/** What the product editor sends. The rules match the database's, so a mistake is explained next to its field. */
const whole = (min: number, max: number) =>
  z.coerce.number({ error: "number" }).int("number").min(min, "number").max(max, "number");
const optionalWhole = (max: number) =>
  z
    .union([z.literal(""), z.null(), z.undefined(), whole(1, max)])
    .transform((v) => (typeof v === "number" ? v : null));

const sku = requiredText(64).transform((v, ctx) => {
  try {
    return normalizeSku(v);
  } catch {
    ctx.addIssue({ code: "custom", message: "sku" });
    return z.NEVER;
  }
});

/** What staff can add. Goods, sets of goods, and gift cards, whose codes are uploaded on their page (ADR 0059). */
export const EDITABLE_TYPES = ["PHYSICAL", "BUNDLE", "GIFT_CARD"] as const;
export type EditableType = (typeof EDITABLE_TYPES)[number];

export const productSchema = z
  .object({
    id: z.uuid().nullable(),
    type: z.enum(EDITABLE_TYPES),
    status: z.enum(PRODUCT_STATUSES),
    ordersPaused: z.boolean(),
    titleEn: requiredText(200),
    titleAr: requiredText(200),
    slug: requiredText(80).regex(SLUG_PATTERN, "slug"),
    sku,
    mpn: optionalText(80),
    ean: optionalText(14).refine((v) => v === null || isValidGtin(v), "ean"),
    brandId: z.uuid().nullable(),
    modelName: optionalText(120),
    categoryId: z.uuid("required"),
    shortDescriptionEn: optionalText(400),
    shortDescriptionAr: optionalText(400),
    descriptionEn: optionalText(8000),
    descriptionAr: optionalText(8000),
    condition: z.enum(["NEW", "REFURBISHED"]),
    price: optionalPounds,
    compareAtPrice: optionalPounds,
    cost: optionalPounds,
    taxClass: z.enum(["STANDARD", "ZERO", "EXEMPT"]),
    lowStockThreshold: whole(0, 10_000),
    warrantyMonths: whole(0, 240),
    weightGrams: optionalWhole(1_000_000),
    lengthMm: optionalWhole(10_000),
    widthMm: optionalWhole(10_000),
    heightMm: optionalWhole(10_000),
    seoTitleEn: optionalText(120),
    seoTitleAr: optionalText(120),
    seoDescriptionEn: optionalText(320),
    seoDescriptionAr: optionalText(320),
    tagIds: z.array(z.uuid()).max(30),
    /** Raw texts by spec key; turned into typed values against the category's definitions. */
    specs: z.record(z.string(), z.union([z.string(), z.boolean()])),
    bundle: z
      .object({
        mode: z.enum(["FIXED", "DISCOUNT_PERCENT", "DISCOUNT_FIXED"]),
        percent: z.coerce.number().min(0, "number").max(100, "number").nullable(),
        discount: optionalPounds,
        items: z.array(z.object({ componentId: z.uuid(), quantity: whole(1, 20) })).max(30),
      })
      .nullable(),
  })
  .superRefine((p, ctx) => {
    const bad = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: path.split("."), message });
    if (p.compareAtPrice !== null && p.price !== null && p.compareAtPrice <= p.price)
      bad("compareAtPrice", "compare_at");
    if (p.type === "BUNDLE") {
      if (!p.bundle) return bad("bundle", "required");
      if (new Set(p.bundle.items.map((i) => i.componentId)).size !== p.bundle.items.length)
        bad("bundle.items", "duplicate_part");
      if (p.bundle.mode === "FIXED" && p.price === null) bad("price", "required");
      if (p.bundle.mode === "DISCOUNT_PERCENT" && p.bundle.percent === null)
        bad("bundle.percent", "required");
      if (p.bundle.mode === "DISCOUNT_FIXED" && p.bundle.discount === null)
        bad("bundle.discount", "required");
      if (p.status === "ACTIVE" && p.bundle.items.length < 2) bad("bundle.items", "two_parts");
    } else if (p.price === null) bad("price", "required");
  });
export type ProductInput = z.output<typeof productSchema>;

/** Form texts as typed spec values: empty fields disappear, numbers and lists are read, the rest is checked by `parseSpecs`. */
export function readSpecs(
  defs: readonly SpecDef[],
  raw: Readonly<Record<string, string | boolean>>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const d of defs) {
    const v = raw[d.key];
    if (v === undefined) continue;
    if (d.type === "BOOLEAN") {
      if (v === true || v === "true") out[d.key] = true;
      else if (v === false || v === "false") out[d.key] = false;
      continue;
    }
    const text = String(v).trim();
    if (!text) continue;
    if (d.type === "NUMBER") out[d.key] = Number(text.replace(",", "."));
    else if (d.type === "STRING_LIST")
      out[d.key] = text
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
    else out[d.key] = text;
  }
  return out;
}
/** The other way: what each spec field shows. */
export const specText = (value: unknown): string | boolean =>
  typeof value === "boolean"
    ? value
    : Array.isArray(value)
      ? value.join(", ")
      : value === null || value === undefined
        ? ""
        : String(value);

export const showcaseSchema = z
  .object({
    id: z.uuid().nullable(),
    productId: z.uuid(),
    type: z.enum(["IMAGE", "IMAGE_TEXT", "FEATURE", "VIDEO"]),
    imageKey: optionalText(200),
    imageAltEn: optionalText(200),
    imageAltAr: optionalText(200),
    titleEn: optionalText(160),
    titleAr: optionalText(160),
    bodyEn: optionalText(2000),
    bodyAr: optionalText(2000),
    captionEn: optionalText(300),
    captionAr: optionalText(300),
    videoUrl: optionalText(300),
    credit: optionalText(200),
    licenseNote: optionalText(300),
  })
  .superRefine((b, ctx) => {
    const need = (path: keyof typeof b) => {
      if (!b[path]) ctx.addIssue({ code: "custom", path: [path], message: "required" });
    };
    if (b.type === "IMAGE" || b.type === "IMAGE_TEXT")
      (["imageKey", "imageAltEn", "imageAltAr", "credit", "licenseNote"] as const).forEach(need);
    if (b.type === "IMAGE_TEXT" || b.type === "FEATURE")
      (["titleEn", "titleAr", "bodyEn", "bodyAr"] as const).forEach(need);
    if (b.type === "VIDEO" && !parseVideoEmbed(b.videoUrl))
      ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "video" });
  });
export type ShowcaseInput = z.output<typeof showcaseSchema>;

export const PRODUCT_CSV_COLUMNS = [
  "sku",
  "title_en",
  "title_ar",
  "category",
  "brand",
  "status",
  "price",
  "compare_at_price",
  "cost",
  "warranty_months",
  "low_stock_threshold",
  "stock",
] as const;

const httpsLink = optionalText(500).refine(
  (v) => v === null || /^https:\/\/[^\s"<>]+$/.test(v),
  "https",
);

/** One picture of a product: its two descriptions and, for a photo made by someone else, who to name. */
export const productImageSchema = z
  .object({
    id: z.uuid(),
    altEn: requiredText(200),
    altAr: requiredText(200),
    fillsFrame: z.boolean(),
    credit: optionalText(160),
    sourceUrl: httpsLink,
    license: optionalText(60),
    licenseUrl: httpsLink,
  })
  .refine((i) => i.credit || !(i.sourceUrl || i.license || i.licenseUrl), {
    path: ["credit"],
    message: "required",
  });
export type ProductImageInput = z.output<typeof productImageSchema>;
