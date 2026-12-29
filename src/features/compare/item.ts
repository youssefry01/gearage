import { ownImages, type CompareItem } from "@/domain/compare-storage";

type Source = {
  slug: string;
  compareGroup: string | null;
  title: { en: string; ar: string };
  image: { url: string } | null;
  /** The photos of a bundle's parts, when they stand for it. */
  partImages: readonly string[];
};

/** The compare-list entry for a card or product page; null for products that cannot be compared. */
export function toCompareItem(p: Source): CompareItem | null {
  if (!p.compareGroup) return null;
  return {
    slug: p.slug,
    group: p.compareGroup,
    title: { en: p.title.en, ar: p.title.ar },
    images: ownImages(p.partImages.length > 0 ? p.partImages : p.image ? [p.image.url] : []),
  };
}
