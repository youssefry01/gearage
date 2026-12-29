import { createHash } from "node:crypto";
import sharp from "sharp";
import { getDb } from "@/server/db";
import { fillsFrame } from "@/server/storage/fills-frame";
import { SupabaseStorageProvider } from "@/server/storage/supabase";
import type { StorageProvider } from "@/server/storage/types";
import { loadSeedData } from "../../prisma/seed/data";
import { keys } from "../../prisma/seed/derive";
import { LICENSE_PLACEHOLDER, LICENSE_VIDEO } from "../../prisma/seed/run";
import { allPlaceholderAssets } from "../../prisma/seed/placeholders";
import { ICECAT_PREFIX, ICECAT_PRODUCTS, icecatCredit, icecatUrl, openPictures } from "./icecat";
import { SHEETS, type SheetRow } from "./product-sheets";

type Values = Record<string, string>;

export const storageOf = (v: Values, allowSvg = false) =>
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
  const answer = await fetch(url, { signal: AbortSignal.timeout(45_000), redirect: "error" });
  if (!answer.ok) throw new Error(`Icecat answered ${answer.status}`);
  return answer;
};

/** A few at a time: quick, and gentle on a free plan. Keeps the order. */
async function inGroups<T, R>(
  items: readonly T[],
  work: (item: T) => Promise<R>,
  size = 10,
): Promise<R[]> {
  const done: R[] = [];
  for (let i = 0; i < items.length; i += size)
    done.push(...(await Promise.all(items.slice(i, i + size).map(work))));
  return done;
}

/** Icecat is slow at times; the same picture usually arrives on the second try. */
async function patiently<T>(work: () => Promise<T>, tries = 3): Promise<T> {
  for (let left = tries - 1; ; left -= 1)
    try {
      return await work();
    } catch (err) {
      if (left <= 0) throw err;
    }
}

const bytesOf = (url: string) =>
  patiently(async () => Buffer.from(await (await get(url)).arrayBuffer()));

/** Smaller, never larger, and in one modern format. Nothing in the picture is changed. */
async function forGallery(url: string) {
  const { data, info } = await sharp(await bytesOf(url))
    .flatten({ background: "#fff" })
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer({ resolveWithObject: true });
  const body = new Uint8Array(data);
  return { body, width: info.width, height: info.height, fillsFrame: await fillsFrame(body) };
}

/** One half of a feature sheet. */
async function forSheet(url: string, row: SheetRow) {
  let picture = sharp(await bytesOf(url));
  if (row.trim) picture = sharp(await picture.trim({ threshold: 30 }).toBuffer());
  return new Uint8Array(
    await picture
      .resize(1200, 800, { fit: row.fit, background: row.background ?? "#0D1114" })
      .flatten({ background: row.background ?? "#0D1114" })
      .webp({ quality: 86 })
      .toBuffer(),
  );
}

/** Per product, with two products at once: more than this and Icecat slows down until downloads time out. */
const DOWNLOADS = 4;

const hashOf = (body: Uint8Array) => createHash("sha256").update(body).digest("hex").slice(0, 12);
const isOurs = (key: string) => key.startsWith("seed/") || key.startsWith(ICECAT_PREFIX);
/** Marks the blocks of a sheet, so a renewal replaces them and never one that staff made. */
const SHEET_NOTE = "Open Icecat, Open Content License (feature sheet by this store)";

const productsOf = (skus: readonly string[]) =>
  getDb().product.findMany({
    where: { sku: { in: [...skus] } },
    select: {
      id: true,
      sku: true,
      titleEn: true,
      titleAr: true,
      images: { select: { storageKey: true }, orderBy: { sortOrder: "asc" } },
      showcaseBlocks: {
        select: { imageKey: true, licenseNote: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
type Product = Awaited<ReturnType<typeof productsOf>>[number];

/** Products on which staff did one of these things. Whatever they chose stays, also when they only removed something. */
async function touched(products: readonly Product[], actions: string[]): Promise<Set<string>> {
  const rows = await getDb().auditLog.findMany({
    where: {
      entityType: "product",
      entityId: { in: products.map((p) => p.id) },
      action: { in: actions },
    },
    select: { entityId: true },
    distinct: ["entityId"],
  });
  return new Set(rows.map((r) => r.entityId));
}

async function putAll(storage: StorageProvider, files: ReadonlyMap<string, Uint8Array>) {
  await inGroups([...files], ([key, body]) =>
    patiently(() => storage.put({ key, body, contentType: "image/webp", overwrite: true })),
  );
}

async function importProduct(
  storage: StorageProvider,
  username: string,
  product: Product,
  ownShowcase: boolean,
) {
  const sku = product.sku!;
  const [brand, code] = ICECAT_PRODUCTS[sku]!;
  const { gallery, banners } = openPictures(
    await patiently(async () => (await get(icecatUrl(username, brand, code))).json()),
  );
  if (gallery.length === 0) throw new Error("no open picture");
  const sheet = SHEETS[sku];
  const mayWriteSheet =
    sheet && !ownShowcase && product.showcaseBlocks.every((b) => b.licenseNote === SHEET_NOTE);
  const had = [
    ...product.images.map((i) => i.storageKey),
    ...(mayWriteSheet ? sheetKeys(product) : []),
  ];
  const wanted = [
    ...gallery.map((p) => p.id),
    ...(mayWriteSheet ? sheet.rows.map((r) => `sheet-${r.picture}`) : []),
  ];
  // The names tell which pictures are there already; only a change is worth downloading them all again.
  const start = `${ICECAT_PREFIX}${sku.toLowerCase()}-`;
  if (
    had.length === wanted.length &&
    wanted.every((part, i) => had[i]!.startsWith(`${start}${part}-`))
  )
    return 0;

  const files = new Map<string, Uint8Array>();
  const name = (part: string, body: Uint8Array) => {
    const key = `${start}${part}-${hashOf(body)}.webp`;
    files.set(key, body);
    return key;
  };
  const notice = icecatCredit(new Date().getUTCFullYear());

  const pictures = await inGroups(gallery, (p) => forGallery(p.url), DOWNLOADS);
  const images = pictures.map(({ body, ...shape }, i) => ({
    productId: product.id,
    storageKey: name(gallery[i]!.id, body),
    altEn: product.titleEn,
    altAr: product.titleAr,
    sortOrder: i,
    ...shape,
    ...notice,
  }));

  const known = new Map([...gallery, ...banners].map((p) => [p.id, p.url]));
  const blocks = mayWriteSheet
    ? [
        ...(await inGroups(
          sheet.rows,
          async (row) => {
            const url = known.get(row.picture);
            if (!url) throw new Error(`picture ${row.picture} of the sheet is not open any more`);
            return {
              type: "IMAGE_TEXT" as const,
              imageKey: name(`sheet-${row.picture}`, await forSheet(url, row)),
              imageAltEn: row.title.en,
              imageAltAr: row.title.ar,
              credit: notice.credit,
              ...row,
            };
          },
          DOWNLOADS,
        )),
        ...sheet.cards.map((card) => ({ type: "FEATURE" as const, ...card })),
      ].map((b, sortOrder) => ({
        productId: product.id,
        type: b.type,
        sortOrder,
        titleEn: b.title.en,
        titleAr: b.title.ar,
        bodyEn: b.body.en,
        bodyAr: b.body.ar,
        licenseNote: SHEET_NOTE,
        ...("imageKey" in b
          ? {
              imageKey: b.imageKey,
              imageAltEn: b.imageAltEn,
              imageAltAr: b.imageAltAr,
              credit: b.credit,
            }
          : {}),
      }))
    : null;

  await putAll(storage, files);
  await getDb().$transaction([
    getDb().productImage.deleteMany({ where: { productId: product.id } }),
    getDb().productImage.createMany({ data: images }),
    ...(blocks
      ? [
          getDb().showcaseBlock.deleteMany({ where: { productId: product.id } }),
          getDb().showcaseBlock.createMany({ data: blocks }),
        ]
      : []),
  ]);
  for (const key of had.filter((k) => k.startsWith(ICECAT_PREFIX) && !files.has(k)))
    await storage.delete(key);
  return files.size;
}

const sheetKeys = (product: Product) =>
  product.showcaseBlocks.flatMap((b) =>
    b.imageKey && b.licenseNote === SHEET_NOTE ? [b.imageKey] : [],
  );

/**
 * Puts the open pictures of the listed products into the store, with a feature sheet for the few that have one. Products
 * whose pictures staff changed are left alone, and so is a showcase they made. Safe to repeat.
 */
export async function importPictures(
  storage: StorageProvider,
  username: string | undefined,
  say: (line: string) => void,
): Promise<void> {
  if (!username) throw new Error("ICECAT_USERNAME is missing: add your Open Icecat username");
  let added = 0;
  const failed: string[] = [];
  const all = await productsOf(Object.keys(ICECAT_PRODUCTS));
  const [arranged, showcased] = await Promise.all([
    touched(all, ["product.image_added", "product.images_changed"]),
    touched(all, ["product.showcase_changed"]),
  ]);
  const products = all.filter((product) => {
    const ours = !arranged.has(product.id) && product.images.every((i) => isOurs(i.storageKey));
    if (!ours) say(`${product.sku}: has its own pictures, left alone`);
    return ours;
  });
  await inGroups(
    products,
    async (product) => {
      try {
        // Counted after waiting: two products finish at the same time.
        const count = await importProduct(storage, username, product, showcased.has(product.id));
        added += count;
      } catch (err) {
        failed.push(`${product.sku}: ${(err as Error).message}`);
      }
    },
    2,
  );
  say(`${added} pictures added or renewed.`);
  if (failed.length > 0) throw new Error(`These kept what they had:\n  ${failed.join("\n  ")}`);
}

/** Takes the sample blocks of the seed out of the showcase: they tell staff to replace them, and visitors would read that. */
export async function clearSamples(say: (line: string) => void): Promise<void> {
  const { count } = await getDb().showcaseBlock.deleteMany({
    where: { licenseNote: { in: [LICENSE_PLACEHOLDER, LICENSE_VIDEO] } },
  });
  say(`${count} sample blocks removed.`);
}

/** Fills in the long description of products that have none in either language. What staff wrote stays. */
export async function writeDescriptions(say: (line: string) => void): Promise<void> {
  let written = 0;
  await inGroups(loadSeedData().products, async (p) => {
    if (!p.description) return;
    const { count } = await getDb().product.updateMany({
      where: { sku: p.sku, descriptionEn: null, descriptionAr: null },
      data: { descriptionEn: p.description.en, descriptionAr: p.description.ar },
    });
    written += count;
  });
  say(`${written} descriptions written.`);
}

/** Takes every Icecat picture out again: the drawings return, the sheets go, then the files. */
export async function removePictures(
  storage: StorageProvider,
  say: (line: string) => void,
): Promise<void> {
  let removed = 0;
  for (const product of await productsOf(Object.keys(ICECAT_PRODUCTS))) {
    const own = product.images.map((i) => i.storageKey).filter((k) => k.startsWith(ICECAT_PREFIX));
    const files = [...own, ...sheetKeys(product)];
    if (files.length === 0) continue;
    await getDb().$transaction([
      getDb().showcaseBlock.deleteMany({
        where: { productId: product.id, licenseNote: SHEET_NOTE },
      }),
      ...(own.length > 0
        ? [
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
          ]
        : []),
    ]);
    for (const key of files) await storage.delete(key);
    removed += files.length;
  }
  say(`${removed} pictures removed; the drawings are back.`);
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
export async function renewDrawings(
  storage: StorageProvider,
  say: (line: string) => void,
): Promise<void> {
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
  await inGroups(updates, async (update): Promise<unknown> => update());
  say(`${assets.length} drawings stored, ${updates.length} places now show the new ones.`);
}
