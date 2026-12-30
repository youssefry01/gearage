import { locales } from "@/i18n/locales";
import type { LocalText } from "@/i18n/text";
import { isValidSlug } from "./catalog";
import { COMPARE_MAX } from "./compare";

/**
 * What the device remembers about the compare list. A small display snapshot (title, thumbnail) is stored so the
 * tray needs no network request; the comparison page itself always reads fresh data from the server. Everything
 * is validated on the way back in: localStorage is untrusted input.
 */
export type CompareItem = {
  slug: string;
  group: string;
  title: LocalText;
  /** Pictures from our own storage: one, two to four parts of a bundle, or none. */
  images: string[];
};

const str = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.length > 0 && v.length <= max ? v : null;

/** The title in the languages the store knows; without the English one the entry is not ours. */
function titleOf(raw: unknown): LocalText | null {
  const given = (raw ?? {}) as Record<string, unknown>;
  const en = str(given["en"], 300);
  if (!en) return null;
  const rest = locales.flatMap((l) => {
    const text = str(given[l], 300);
    return text ? [[l, text] as const] : [];
  });
  return { ...Object.fromEntries(rest), en };
}

/** The address hosted pictures start with (next.config.ts); empty when the site serves them itself. */
const PICTURES = process.env.NEXT_PUBLIC_PICTURES ?? "";

/** Only our own pictures: a path on this site, or an address under the picture storage. No other host, no traversal. */
export const isOwnImage = (v: unknown, pictures = PICTURES): v is string =>
  typeof v === "string" &&
  v.length <= 400 &&
  ((v.startsWith("/") && !v.startsWith("//")) ||
    (pictures !== "" && v.startsWith(`${pictures}/`))) &&
  !v.includes("\\") &&
  !v.includes("..") &&
  !/[\u0000-\u001f]/.test(v);

const MAX_IMAGES = 4;
export const ownImages = (list: unknown): string[] =>
  Array.isArray(list) ? list.filter((v) => isOwnImage(v)).slice(0, MAX_IMAGES) : [];

export function parseStoredCompare(raw: unknown): CompareItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CompareItem[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const e = entry as Record<string, unknown>;
    const slug = str(e["slug"], 80);
    const group = str(e["group"], 200);
    const title = titleOf(e["title"]);
    if (!slug || !isValidSlug(slug) || !group || !title) continue;
    if (out.some((o) => o.slug === slug)) continue;
    // One group per list: a tampered or older list with mixed groups keeps the first group.
    if (out[0] && out[0].group !== group) continue;
    out.push({
      slug,
      group,
      title,
      // Lists saved before had one `image`.
      images: ownImages(e["images"] ?? [e["image"]]),
    });
    if (out.length >= COMPARE_MAX) break;
  }
  return out;
}
