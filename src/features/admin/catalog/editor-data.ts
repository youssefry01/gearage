import { poundsText } from "@/domain/admin-input";
import { EDITABLE_TYPES, specText, type EditableType } from "@/domain/product-admin";
import type { Locale } from "@/i18n/locales";
import { columnIn } from "@/i18n/text";
import type { Editor } from "@/server/services/admin-product.service";
import type { EditorPart, EditorValues } from "./product-editor";

const s = (v: string | number | null | undefined) =>
  v === null || v === undefined ? "" : String(v);

/** Turns database rows into what the editor's fields show. */
export function editorProps(e: Editor, locale: Locale, type: EditableType) {
  const p = e.product;
  const values: EditorValues = {
    id: p?.id ?? null,
    type: p ? (EDITABLE_TYPES.find((x) => x === p.type) ?? "PHYSICAL") : type,
    status: p?.status ?? "DRAFT",
    ordersPaused: p?.ordersPaused ?? false,
    condition: p?.condition ?? "NEW",
    // VAT on gift cards is due when they are spent, not when they are sold; an accountant must confirm it (HANDOFF).
    taxClass: p?.taxClass ?? (type === "GIFT_CARD" ? "EXEMPT" : "STANDARD"),
    tagIds: p?.tags.map((t) => t.tagId) ?? [],
    specs: Object.fromEntries(
      Object.entries((p?.specs ?? {}) as Record<string, unknown>).map(([k, v]) => [k, specText(v)]),
    ),
    mode: p?.bundlePricingMode ?? "FIXED",
    items: p?.bundleItems ?? [],
    text: {
      titleEn: s(p?.titleEn),
      titleAr: s(p?.titleAr),
      slug: s(p?.slug),
      sku: s(p?.sku),
      mpn: s(p?.mpn),
      ean: s(p?.ean),
      brandId: s(p?.brandId),
      modelName: s(p?.modelName),
      categoryId: s(p?.categoryId),
      shortDescriptionEn: s(p?.shortDescriptionEn),
      shortDescriptionAr: s(p?.shortDescriptionAr),
      descriptionEn: s(p?.descriptionEn),
      descriptionAr: s(p?.descriptionAr),
      price: poundsText(p?.price),
      compareAtPrice: poundsText(p?.compareAtPrice),
      cost: poundsText(p?.cost),
      lowStockThreshold: s(p?.lowStockThreshold ?? 3),
      warrantyMonths: s(p?.warrantyMonths ?? 0),
      weightGrams: s(p?.weightGrams),
      lengthMm: s(p?.lengthMm),
      widthMm: s(p?.widthMm),
      heightMm: s(p?.heightMm),
      seoTitleEn: s(p?.seoTitleEn),
      seoTitleAr: s(p?.seoTitleAr),
      seoDescriptionEn: s(p?.seoDescriptionEn),
      seoDescriptionAr: s(p?.seoDescriptionAr),
      percent: p?.bundleDiscountBps ? String(p.bundleDiscountBps / 100) : "",
      discount: poundsText(p?.bundleDiscountAmount),
    },
  };
  const parts: EditorPart[] = e.parts.map((x) => ({
    id: x.id,
    title: columnIn(x, "title", locale),
    sku: x.sku,
    price: x.price ?? 0,
    cost: x.cost,
    onHand: x.inventory?.onHand ?? 0,
    path: x.category.path,
    specs: x.specs as Record<string, unknown>,
  }));
  return {
    initial: values,
    locale,
    parts: values.type === "BUNDLE" ? parts : [],
    specs: values.type === "BUNDLE" ? {} : e.specs,
    categories: e.categories.map((c) => ({
      id: c.id,
      path: c.path,
      label: `${"\u2003".repeat(c.depth - 1)}${columnIn(c, "name", locale)}`,
    })),
    brands: e.brands.map((b) => ({ id: b.id, label: columnIn(b, "name", locale) })),
    tags: e.tags.map((t) => ({ id: t.id, label: columnIn(t, "name", locale) })),
  };
}
