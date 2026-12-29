import {
  categoryPathOfRole,
  PART_ROLES,
  roleOfCategoryPath,
  type PartRole,
} from "@/domain/compatibility";
import { RULE_SPECS, type BuildChoice } from "@/domain/pc-build";
import type { Bilingual } from "@/domain/product-page";
import {
  fetchCompareRows,
  fetchPartsUnder,
  type CompareRow,
} from "@/server/repositories/product.repository";
import { publicImageUrl } from "@/server/storage/public-url";

/** A part as the PC Builder shows and checks it: price, stock and only the specs the compatibility rules read. */
export type BuilderPart = {
  id: string;
  slug: string;
  role: PartRole;
  title: Bilingual;
  brand: Bilingual | null;
  price: number;
  /** null = not stock-tracked. */
  available: number | null;
  ordersPaused: boolean;
  image: string | null;
  specs: Record<string, unknown>;
};

/** More parts than this per role would need paging; the list is searched in the browser. */
export const BUILDER_LIST_MAX = 300;

function toPart(r: CompareRow): BuilderPart | null {
  const role = r.type === "PHYSICAL" ? roleOfCategoryPath(r.categoryPath) : null;
  if (!role) return null;
  return {
    id: r.id,
    slug: r.slug,
    role,
    title: { en: r.titleEn, ar: r.titleAr },
    brand: r.brandNameEn ? { en: r.brandNameEn, ar: r.brandNameAr ?? r.brandNameEn } : null,
    price: r.effectivePrice,
    available: r.available,
    ordersPaused: r.ordersPaused,
    image: r.imageKey ? publicImageUrl(r.imageKey) : null,
    specs: Object.fromEntries(
      RULE_SPECS[role].flatMap((k) => (r.specs[k] === undefined ? [] : [[k, r.specs[k]]])),
    ),
  };
}

/** Everything a shopper can pick for one role. */
export async function listParts(role: PartRole): Promise<BuilderPart[]> {
  const rows = await fetchPartsUnder(categoryPathOfRole(role), BUILDER_LIST_MAX);
  return rows.flatMap((r) => toPart(r) ?? []);
}

/** The parts named in the address. A part that is hidden, unknown or in the wrong place is left out and counted. */
export async function getBuild(
  choice: BuildChoice,
): Promise<{ parts: (BuilderPart & { quantity: number })[]; missing: number }> {
  const wanted = PART_ROLES.flatMap((role) => (choice[role] ?? []).map((c) => ({ role, ...c })));
  if (wanted.length === 0 || !process.env.DATABASE_URL) return { parts: [], missing: 0 };
  const bySlug = new Map(
    (await fetchCompareRows(wanted.map((w) => w.slug))).map((r) => [r.slug, toPart(r)]),
  );
  const parts = wanted.flatMap((w) => {
    const part = bySlug.get(w.slug);
    return part && part.role === w.role ? [{ ...part, quantity: w.quantity }] : [];
  });
  return { parts, missing: wanted.length - parts.length };
}
