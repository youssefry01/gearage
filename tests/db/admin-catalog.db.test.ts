import sharp from "sharp";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { productSchema, productImageSchema } from "@/domain/product-admin";
import { importPictures } from "../../scripts/lib/hosted-pictures";
import { ICECAT_PREFIX, ICECAT_PRODUCTS } from "../../scripts/lib/icecat";
import { db, makeCategory, makeProduct, onHandOf, resetData, expectDbError } from "./helpers";

const { LocalStorageProvider } = await import("@/server/storage/local");
const store = new LocalStorageProvider(mkdtempSync(join(tmpdir(), "img-")));
vi.mock("@/server/storage", async (original) => ({
  ...(await original<object>()),
  getStorage: () => store,
}));
const products = await import("@/server/services/admin-product.service");
const taxonomy = await import("@/server/services/admin-taxonomy.service");
const { clearCategoryCaches } = await import("@/server/services/category.service");
const ME = { id: "00000000-0000-4000-8000-000000000001", label: "Sara" };
beforeEach(async () => {
  await resetData();
  clearCategoryCaches();
});

/** One picture as the editor sends it. */
const image = (id: string, over: Record<string, unknown> = {}) =>
  productImageSchema.parse({
    id,
    altEn: "a",
    altAr: "b",
    fillsFrame: false,
    credit: "",
    sourceUrl: "",
    license: "",
    licenseUrl: "",
    ...over,
  });
const form = (over: Record<string, unknown>) =>
  productSchema.parse({
    id: null,
    type: "PHYSICAL",
    status: "DRAFT",
    ordersPaused: false,
    titleEn: "New CPU",
    titleAr: "معالج",
    slug: "new-cpu",
    sku: "CPU-1",
    brandId: null,
    condition: "NEW",
    price: "1000",
    taxClass: "STANDARD",
    lowStockThreshold: "3",
    warrantyMonths: "12",
    weightGrams: "",
    lengthMm: "",
    widthMm: "",
    heightMm: "",
    tagIds: [],
    specs: {},
    bundle: null,
    ...over,
  });

describe("saving products", () => {
  it("creates a draft with a stock row, then publishes only when the specs are complete", async () => {
    const c = await makeCategory("components/cpus");
    await db().specDefinition.createMany({
      data: [
        {
          categoryId: c.id,
          key: "cores",
          type: "NUMBER",
          labelEn: "Cores",
          labelAr: "أنوية",
          required: true,
          minValue: 1,
          maxValue: 128,
        },
      ],
    });
    const { id } = await products.saveProduct(form({ categoryId: c.id }), ME);
    expect(await onHandOf(id)).toBe(0);
    const live = { id, categoryId: c.id, status: "ACTIVE" };
    await expect(products.saveProduct(form(live), ME)).rejects.toMatchObject({
      details: { field: "specs.cores", issue: "spec" },
    });
    await expect(
      products.saveProduct(form({ ...live, specs: { cores: "999" } }), ME),
    ).rejects.toMatchObject({ details: { field: "specs.cores" } });
    await products.saveProduct(form({ ...live, specs: { cores: "8" }, price: "1200" }), ME);
    expect(await db().product.findUniqueOrThrow({ where: { id } })).toMatchObject({
      status: "ACTIVE",
      price: 120_000,
      specs: { cores: 8 },
    });
    const last = await db().auditLog.findFirstOrThrow({ where: { action: "product.updated" } });
    expect(last.details).toEqual({
      status: { from: "DRAFT", to: "ACTIVE" },
      price: { from: 100_000, to: 120_000 },
    });
  });

  it("names the field when an address or SKU is taken", async () => {
    const p = await makeProduct({ slug: "taken", sku: "TAKEN" });
    await expect(
      products.saveProduct(form({ categoryId: p.categoryId, slug: "taken" }), ME),
    ).rejects.toMatchObject({ details: { field: "slug", issue: "taken" } });
    await expect(
      products.saveProduct(form({ categoryId: p.categoryId, sku: "taken" }), ME),
    ).rejects.toMatchObject({ details: { field: "sku", issue: "taken" } });
  });

  it("builds a bundle from parts and protects a part a live bundle needs", async () => {
    const [a, b] = [await makeProduct({ price: 60_000 }), await makeProduct({ price: 40_000 })];
    const c = await makeCategory("pc-bundles");
    const bundle = {
      mode: "DISCOUNT_PERCENT",
      percent: 10,
      discount: "",
      items: [
        { componentId: a.id, quantity: 1 },
        { componentId: b.id, quantity: 2 },
      ],
    };
    const { id } = await products.saveProduct(
      form({ type: "BUNDLE", status: "ACTIVE", categoryId: c.id, price: "", bundle }),
      ME,
    );
    const { rows } = await products.listAdminProducts({ type: "BUNDLE" });
    expect(rows[0]).toMatchObject({ id, price: null, effectivePrice: 126_000 });
    await expect(products.deleteProduct(a.id, ME)).rejects.toMatchObject({
      details: { issue: "in_bundle" },
    });
    await expect(
      products.bulkEdit({ ids: [a.id, b.id], change: { kind: "status", status: "ARCHIVED" } }, ME),
    ).rejects.toMatchObject({ details: { issue: "in_bundle" } });
    expect(await db().product.count({ where: { status: "ARCHIVED" } })).toBe(0);
    await products.deleteProduct(id, ME);
    await products.deleteProduct(a.id, ME);
  });

  it("changes many prices in whole pounds and keeps the old one as the 'was' price", async () => {
    const a = await makeProduct({ price: 99_900 });
    await products.bulkEdit({ ids: [a.id], change: { kind: "price", percent: -15 } }, ME);
    expect(await db().product.findUniqueOrThrow({ where: { id: a.id } })).toMatchObject({
      price: 84_900,
      compareAtPrice: 99_900,
    });
    await products.bulkEdit({ ids: [a.id], change: { kind: "price", percent: 50 } }, ME);
    expect(await db().product.findUniqueOrThrow({ where: { id: a.id } })).toMatchObject({
      price: 127_400,
      compareAtPrice: null,
    });
  });
});

describe("pausing orders for products", () => {
  it("changes many at once, writes down who did it, and leaves the rest alone", async () => {
    const [a, b] = [await makeProduct(), await makeProduct()];
    const pause = (paused: boolean, ids = [a.id]) =>
      products.bulkEdit({ ids, change: { kind: "orders", paused } }, ME);
    expect(await pause(true)).toEqual({ changed: 1 });
    expect(await pause(true)).toEqual({ changed: 0 });
    const paused = await db().product.findMany({ where: { ordersPaused: true } });
    expect(paused.map((p) => p.id)).toEqual([a.id]);
    expect(await pause(false, [a.id, b.id])).toEqual({ changed: 1 });
    expect(await db().auditLog.findMany({ orderBy: { createdAt: "asc" } })).toMatchObject([
      { entityId: a.id, details: { ordersPaused: { from: false, to: true } } },
      { entityId: a.id, details: { ordersPaused: { from: true, to: false } } },
    ]);
  });
});

describe("images", () => {
  it("re-encodes an upload, drops what was hidden in it and refuses a disguised file", async () => {
    const jpeg = await sharp({
      create: { width: 3000, height: 1000, channels: 3, background: "#f50" },
    })
      .withExif({ IFD0: { Copyright: "SECRET-LOCATION" } })
      .jpeg()
      .toBuffer();
    expect(jpeg.toString("latin1")).toContain("SECRET-LOCATION");
    const stored = await products.storeUpload("products", new Uint8Array(jpeg));
    expect(stored).toMatchObject({ width: 2000, height: 667 });
    expect(stored.key).toMatch(/^products\/[0-9a-f]{20}\.webp$/);
    expect(await store.exists(stored.key)).toBe(true);
    for (const bad of [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      "MZ not a picture",
    ])
      await expect(
        products.storeUpload("products", new TextEncoder().encode(bad)),
      ).rejects.toMatchObject({ details: { issue: "bad_image" } });
    const p = await makeProduct();
    await products.addImage(p.id, stored, ME);
    await products.addImage(p.id, stored, ME);
    const [x, y] = await db().productImage.findMany({
      where: { productId: p.id },
      orderBy: { sortOrder: "asc" },
    });
    await products.saveImages(
      p.id,
      [
        image(y!.id, {
          altEn: "Front",
          altAr: "أمام",
          fillsFrame: true,
          credit: "Mona",
          license: "CC BY 4.0",
        }),
      ],
      ME,
    );
    expect(await db().productImage.findMany({ where: { productId: p.id } })).toMatchObject([
      {
        id: y!.id,
        altEn: "Front",
        fillsFrame: true,
        sortOrder: 0,
        credit: "Mona",
        license: "CC BY 4.0",
        sourceUrl: null,
      },
    ]);
    // A licence that credits nobody, or a link that is not https, is refused by the form and by the database.
    expect(() => image(y!.id, { license: "CC BY 4.0" })).toThrow();
    expect(() => image(y!.id, { credit: "Mona", sourceUrl: "javascript:alert(1)" })).toThrow();
    for (const data of [{ credit: null }, { sourceUrl: "http://example.test" }])
      await expectDbError(
        db().productImage.update({ where: { id: y!.id }, data }),
        /product_image_credit_check/,
      );
    await expect(products.saveImages(p.id, [image(x!.id)], ME)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

describe("the picture import (npm run hosting -- pictures)", () => {
  it("leaves a product alone once staff changed its pictures, even by only removing one", async () => {
    const [sku, other] = Object.keys(ICECAT_PRODUCTS) as [string, string];
    const [mine, untouched] = [await makeProduct({ sku }), await makeProduct({ sku: other })];
    for (const { id } of [mine, untouched])
      await db().productImage.createMany({
        data: [0, 1].map((i) => ({
          productId: id,
          storageKey: `${ICECAT_PREFIX}x-${i}.webp`,
          altEn: "a",
          altAr: "b",
          width: 10,
          height: 10,
          sortOrder: i,
        })),
      });
    const [, kept] = await db().productImage.findMany({
      where: { productId: mine.id },
      orderBy: { sortOrder: "asc" },
    });
    await products.saveImages(mine.id, [image(kept!.id)], ME);
    const asked = vi.fn(async (_url: string) => new Response("", { status: 404 }));
    vi.stubGlobal("fetch", asked);
    const said: string[] = [];
    try {
      // Only the other one is looked up; its answer is an error here, so it keeps what it had.
      await expect(importPictures(store, "someone", (l) => said.push(l))).rejects.toThrow(other);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(said).toContain(`${sku}: has its own pictures, left alone`);
    const wanted = new URL(asked.mock.calls[0]![0]).searchParams;
    expect([...wanted.values()]).toContain(ICECAT_PRODUCTS[other]![1]);
    expect(await db().productImage.count({ where: { productId: mine.id } })).toBe(1);
  });
});

describe("CSV", () => {
  it("round-trips: importing an untouched export changes nothing", async () => {
    await makeProduct({ price: 125_050, onHand: 4 });
    await makeProduct({ price: 9_900, compareAtPrice: 12_000, onHand: 0 });
    expect(await products.importProducts(await products.exportProducts(), true, ME)).toEqual({
      creates: 0,
      updates: 0,
      unchanged: 2,
      errors: [],
    });
  });

  it("updates, creates drafts and counts stock through the history; one bad line stops everything", async () => {
    const p = await makeProduct({ sku: "A-1", price: 10_000, onHand: 4 });
    const head = "sku,title_en,title_ar,category,price,stock";
    const bad = `${head}\nA-1,,,,150,9\nB-1,New GPU,كارت,components/cpus,abc,1\nB-1,x,y,nowhere,1,1`;
    const plan = await products.importProducts(bad, true, ME);
    expect(plan.errors.map((e) => `${e.line}:${e.column}:${e.issue}`)).toEqual([
      "3:price:amount",
      "4:sku:duplicate",
    ]);
    expect((await db().product.findUniqueOrThrow({ where: { id: p.id } })).price).toBe(10_000);
    const good = `${head}\nA-1,,,,150,9\nB-1,New GPU,كارت,components/cpus,2500.5,1`;
    expect(await products.importProducts(good, false, ME)).toMatchObject({
      creates: 1,
      updates: 1,
    });
    expect(await db().product.count()).toBe(1);
    await products.importProducts(good, true, ME);
    expect(await onHandOf(p.id)).toBe(9);
    expect(
      await db().inventoryAdjustment.findFirstOrThrow({ where: { productId: p.id } }),
    ).toMatchObject({ delta: 5, reason: "COUNT", actorId: ME.id });
    expect(await db().product.findFirstOrThrow({ where: { sku: "B-1" } })).toMatchObject({
      status: "DRAFT",
      price: 250_050,
      slug: "new-gpu",
    });
  });
});

describe("categories", () => {
  const cat = (over: object) => ({
    id: null,
    parentId: null,
    slug: "x",
    nameEn: "X",
    nameAr: "س",
    descriptionEn: null,
    descriptionAr: null,
    seoTitleEn: null,
    seoTitleAr: null,
    seoDescriptionEn: null,
    seoDescriptionAr: null,
    sortOrder: 0,
    isActive: true,
    ...over,
  });
  it("moves the addresses of everything below a renamed category, and never makes a loop", async () => {
    const leaf = await makeCategory("components/cpus/amd");
    const root = await db().category.findUniqueOrThrow({ where: { path: "components" } });
    await taxonomy.saveCategory(cat({ id: root.id, slug: "parts", nameEn: "Parts" }), ME);
    expect(
      (await db().category.findMany({ orderBy: { depth: "asc" } })).map((c) => c.path),
    ).toEqual(["parts", "parts/cpus", "parts/cpus/amd"]);
    await expect(
      taxonomy.saveCategory(cat({ id: root.id, slug: "parts", parentId: leaf.id }), ME),
    ).rejects.toMatchObject({ details: { issue: "own_child" } });
    await expect(
      taxonomy.saveCategory(cat({ slug: "deep", parentId: leaf.id }), ME),
    ).rejects.toMatchObject({ details: { issue: "too_deep" } });
  });
  it("deletes only what nothing uses", async () => {
    const p = await makeProduct();
    await expect(taxonomy.deleteTaxonomy("category", p.categoryId, ME)).rejects.toMatchObject({
      details: { issue: "in_use" },
    });
    const empty = await makeCategory("empty");
    await taxonomy.deleteTaxonomy("category", empty.id, ME);
    expect(await db().category.count({ where: { id: empty.id } })).toBe(0);
  });
});
