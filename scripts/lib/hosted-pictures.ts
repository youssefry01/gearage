import { createHash } from "node:crypto";
import sharp from "sharp";
import { getDb } from "@/server/db";
import { MAX_IMAGE_BYTES, sniffImageType } from "@/server/storage/images";
import { SupabaseStorageProvider } from "@/server/storage/supabase";
import { keys } from "../../prisma/seed/derive";
import { allPlaceholderAssets } from "../../prisma/seed/placeholders";
import { ICECAT_PREFIX, ICECAT_PRODUCTS, icecatCredit, icecatUrl, mainPicture } from "./icecat";

type Values = Record<string, string>;

const storageOf = (v: Values, allowSvg = false) =>
  new SupabaseStorageProvider(
    {
      url: v.SUPABASE_URL!,
      serviceKey: v.SUPABASE_SERVICE_KEY!,
      bucket: v.SUPABASE_BUCKET!,
      publicBaseUrl: v.STORAGE_PUBLIC_BASE_URL!,
    },
    fetch,
    { allowSvg },
  );

const get = async (url: string) => {
  const answer = await fetch(url, { signal: AbortSignal.timeout(30_000), redirect: "error" });
  if (!answer.ok) throw new Error(`Icecat answered ${answer.status}`);
  return answer;
};

/** The maker's file as it is. Only one that is too large for the store is made smaller. */
async function download(username: string, brand: string, code: string) {
  const url = mainPicture(await (await get(icecatUrl(username, brand, code))).json());
  if (!url) throw new Error("no open picture");
  let body = new Uint8Array(await (await get(url)).arrayBuffer());
  if (body.byteLength > MAX_IMAGE_BYTES)
    body = new Uint8Array(
      await sharp(body)
        .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 90 })
        .toBuffer(),
    );
  const contentType = sniffImageType(body);
  const { width, height } = await sharp(body).metadata();
  if (!contentType || contentType === "image/svg+xml" || !width || !height)
    throw new Error("not a picture");
  return { body, contentType, width, height };
}

const EXTENSION = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const isOurs = (key: string) => key.startsWith("seed/") || key.startsWith(ICECAT_PREFIX);

const productsOf = (skus: readonly string[]) =>
  getDb().product.findMany({
    where: { sku: { in: [...skus] } },
    select: {
      id: true,
      sku: true,
      titleEn: true,
      titleAr: true,
      images: { select: { storageKey: true } },
    },
  });

/** Puts the listed pictures into the store. Products whose pictures staff changed are left alone. */
export async function importPictures(values: Values, say: (line: string) => void): Promise<void> {
  const username = values.ICECAT_USERNAME;
  if (!username) throw new Error("ICECAT_USERNAME is missing: add your Open Icecat username");
  const storage = storageOf(values);
  const now = new Date();
  let added = 0;
  const failed: string[] = [];
  for (const product of await productsOf(Object.keys(ICECAT_PRODUCTS))) {
    if (!product.images.every((i) => isOurs(i.storageKey))) {
      say(`${product.sku}: has its own pictures, left alone`);
      continue;
    }
    try {
      const [brand, code] = ICECAT_PRODUCTS[product.sku!]!;
      const { body, contentType, width, height } = await download(username, brand, code);
      const hash = createHash("sha256").update(body).digest("hex").slice(0, 12);
      const storageKey = `${ICECAT_PREFIX}${product.sku!.toLowerCase()}-${hash}.${EXTENSION[contentType as keyof typeof EXTENSION]}`;
      if (product.images.some((i) => i.storageKey === storageKey)) continue;
      await storage.put({ key: storageKey, body, contentType, overwrite: true });
      const old = product.images
        .map((i) => i.storageKey)
        .filter((k) => k.startsWith(ICECAT_PREFIX));
      await getDb().$transaction([
        getDb().productImage.deleteMany({ where: { productId: product.id } }),
        getDb().productImage.create({
          data: {
            productId: product.id,
            storageKey,
            altEn: product.titleEn,
            altAr: product.titleAr,
            width,
            height,
            sortOrder: 0,
            ...icecatCredit(now.getUTCFullYear()),
          },
        }),
      ]);
      for (const key of old) await storage.delete(key);
      added += 1;
    } catch (err) {
      failed.push(`${product.sku}: ${(err as Error).message}`);
    }
  }
  say(`${added} pictures added or renewed.`);
  if (failed.length > 0) throw new Error(`These kept what they had:\n  ${failed.join("\n  ")}`);
}

/** Takes every Icecat picture out again: the drawings return, then the files go. */
export async function removePictures(values: Values, say: (line: string) => void): Promise<void> {
  const storage = storageOf(values);
  let removed = 0;
  for (const product of await productsOf(Object.keys(ICECAT_PRODUCTS))) {
    const files = product.images
      .map((i) => i.storageKey)
      .filter((k) => k.startsWith(ICECAT_PREFIX));
    if (files.length === 0) continue;
    await getDb().$transaction([
      getDb().productImage.deleteMany({ where: { productId: product.id } }),
      getDb().productImage.createMany({
        data: [0, 1].map((i) => ({
          productId: product.id,
          storageKey: keys.product(product.sku!, i + 1),
          altEn: `${product.titleEn} (illustrative placeholder)`,
          altAr: `${product.titleAr} (صورة توضيحية مؤقتة)`,
          width: 800,
          height: 800,
          sortOrder: i,
        })),
      }),
    ]);
    for (const key of files) await storage.delete(key);
    removed += files.length;
  }
  say(`${removed} pictures removed; the drawings are back.`);
}

/** Ten at a time: quick, and gentle on a free plan. */
async function inGroups<T>(items: readonly T[], work: (item: T) => Promise<unknown>) {
  for (let i = 0; i < items.length; i += 10) await Promise.all(items.slice(i, i + 10).map(work));
}

const unversioned = (key: string) => key.replace(/^seed\/v\d+\//, "seed/");

/**
 * Finds the current drawing for a key that still shows an older one: `seed/products/x.svg` and `seed/v2/products/x.svg` are
 * the same drawing in two styles. null for a photo, an upload, an unknown drawing and one that is current already.
 */
export function currentDrawing(current: readonly string[]): (key: string | null) => string | null {
  const byName = new Map(current.map((key) => [unversioned(key), key]));
  return (key) => {
    const to = key?.startsWith("seed/") && key.endsWith(".svg") && byName.get(unversioned(key));
    return to && to !== key ? to : null;
  };
}

/**
 * Puts the current drawings into the store and points every row that still shows an older drawing at them. Photos and
 * uploads are left alone. The old files stay: pages kept by a browser or a cache still ask for them.
 */
export async function renewDrawings(values: Values, say: (line: string) => void): Promise<void> {
  const storage = storageOf(values, true);
  const assets = allPlaceholderAssets();
  await inGroups(assets, (asset) =>
    storage.put({
      key: asset.key,
      body: new TextEncoder().encode(asset.svg),
      contentType: "image/svg+xml",
      overwrite: true,
    }),
  );
  const next = currentDrawing(assets.map((a) => a.key));
  const db = getDb();
  const [images, blocks, categories, brands] = await Promise.all([
    db.productImage.findMany({ select: { id: true, storageKey: true } }),
    db.showcaseBlock.findMany({ select: { id: true, imageKey: true } }),
    db.category.findMany({ select: { id: true, imageKey: true } }),
    db.brand.findMany({ select: { id: true, logoKey: true } }),
  ]);
  const updates = [
    ...images.flatMap(({ id, storageKey }) => {
      const to = next(storageKey);
      return to ? [() => db.productImage.update({ where: { id }, data: { storageKey: to } })] : [];
    }),
    ...blocks.flatMap(({ id, imageKey }) => {
      const to = next(imageKey);
      return to ? [() => db.showcaseBlock.update({ where: { id }, data: { imageKey: to } })] : [];
    }),
    ...categories.flatMap(({ id, imageKey }) => {
      const to = next(imageKey);
      return to ? [() => db.category.update({ where: { id }, data: { imageKey: to } })] : [];
    }),
    ...brands.flatMap(({ id, logoKey }) => {
      const to = next(logoKey);
      return to ? [() => db.brand.update({ where: { id }, data: { logoKey: to } })] : [];
    }),
  ];
  // Not one transaction: over the internet it would run out of time. Each row stands alone, and a second run finishes the rest.
  await inGroups(updates, (update) => update());
  say(`${assets.length} drawings stored, ${updates.length} places now show the new ones.`);
}
