/**
 * Licensed product pictures in the sample catalog, by SKU: `prisma/seed/photos/<sku>.webp`. None at the moment, so every
 * product shows its drawn placeholder. A picture needs a licence that covers a shop, and its owner, source and licence are
 * shown under it. How to add one: docs/ASSETS.md.
 */
export type SeedPhoto = {
  credit: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string | null;
  width: number;
  height: number;
};

export const photos: Readonly<Record<string, SeedPhoto>> = {};
