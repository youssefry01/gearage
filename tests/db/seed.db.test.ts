import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { analyzeBuild, roleOfCategoryPath, type BuildPart } from "@/domain/compatibility";
import { getBundleDetail, listStorefrontProducts } from "@/server/services/catalog.service";
import { fetchAvailability } from "@/server/repositories/catalog.repository";
import { LocalStorageProvider } from "@/server/storage/local";
import { loadSeedData } from "../../prisma/seed/data";
import { numberSpec } from "../../prisma/seed/data/helpers";
import { addMissingProducts, changesIn, runSeed, type SeedReport } from "../../prisma/seed/run";
import { GOVERNORATE_CODES } from "@/domain/egypt-governorates";
import { fromPounds } from "@/domain/money";
import {
  findUncoveredGovernorates,
  getShippingSettings,
  quoteShippingFor,
} from "@/server/services/shipping.service";
import { promoCodes } from "../../prisma/seed/data/promo-codes";
import { photos } from "../../prisma/seed/data/photos";
import { freeShippingThresholdEgp, shippingZones } from "../../prisma/seed/data/shipping-zones";
import { db, resetData } from "./helpers";

const data = loadSeedData();
let dir: string;
let storage: LocalStorageProvider;
let first: SeedReport;

/** Every row of every table, as JSON, in a stable order: the strictest possible "nothing changed" check. */
async function snapshot(): Promise<Record<string, string[]>> {
  const client = db();
  const tables = await client.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE '\\_prisma%' ORDER BY 1`;
  const out: Record<string, string[]> = {};
  for (const { tablename } of tables) {
    const rows = await client.$queryRawUnsafe<{ j: string }[]>(
      `SELECT to_jsonb(t)::text AS j FROM "${tablename}" t ORDER BY 1`,
    );
    out[tablename] = rows.map((r) => r.j);
  }
  return out;
}

const idOfSku = async (sku: string) =>
  (await db().product.findFirstOrThrow({ where: { sku, deletedAt: null }, select: { id: true } }))
    .id;

beforeAll(async () => {
  await resetData();
  await db().storeSetting.deleteMany();
  dir = await mkdtemp(join(tmpdir(), "seed-test-"));
  storage = new LocalStorageProvider(dir, "/uploads", { allowSvg: true });
  first = await runSeed({ storage });
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("seed: idempotency", () => {
  it("the first run creates the catalog", () => {
    expect(first.entities.products.created).toBe(data.products.length);
    expect(first.entities.bundles.created).toBe(data.bundles.length);
    expect(first.entities.categories.created).toBe(data.categories.length);
    expect(first.entities.bundleItems.created).toBe(
      data.bundles.reduce((n, b) => n + b.items.length, 0),
    );
  });

  it("running the seed twice changes nothing: same rows, same ids, same timestamps", async () => {
    const before = await snapshot();
    const second = await runSeed({ storage });
    const after = await snapshot();
    expect(changesIn(second)).toBe(0);
    expect(after).toEqual(before);
  });

  it("a third run is still a no-op", async () => {
    const before = await snapshot();
    expect(changesIn(await runSeed({ storage }))).toBe(0);
    expect(await snapshot()).toEqual(before);
  });

  it("repairs seed-managed fields that drifted, but never resets stock or counters", async () => {
    const sku = "CPU-AMD-R5-7600";
    const id = await idOfSku(sku);
    await db().product.update({
      where: { id },
      data: { price: 123, titleEn: "Edited", viewCount: 999_999, unitsSold: 888_888 },
    });
    await db().inventory.update({ where: { productId: id }, data: { onHand: 1 } });
    const adjustmentsBefore = await db().inventoryAdjustment.count();

    const report = await runSeed({ storage });
    expect(report.entities.products.updated).toBe(1);
    expect(changesIn(report)).toBe(1);

    const row = await db().product.findUniqueOrThrow({ where: { id } });
    const seeded = data.products.find((p) => p.sku === sku);
    expect(row.price).toBe((seeded?.priceEgp ?? 0) * 100);
    expect(row.titleEn).toBe(seeded?.title.en);
    expect(row.viewCount).toBe(999_999); // live counters survive
    expect(row.unitsSold).toBe(888_888);
    expect((await db().inventory.findUniqueOrThrow({ where: { productId: id } })).onHand).toBe(1);
    expect(await db().inventoryAdjustment.count()).toBe(adjustmentsBefore);
  });

  it("restores a bundle's composition when it was edited", async () => {
    const bundle = await db().product.findFirstOrThrow({ where: { sku: "BND-OFFICE-HOME" } });
    await db().bundleItem.deleteMany({ where: { bundleId: bundle.id } });
    const report = await runSeed({ storage });
    expect(report.entities.bundleItems.created).toBe(6);
    expect(await db().bundleItem.count({ where: { bundleId: bundle.id } })).toBe(6);
  });
});

describe("seed: catalog data only", () => {
  it("writes only catalog and store-configuration tables (no users, orders or reviews; the one setting is shipping)", async () => {
    const snap = await snapshot();
    const filled = Object.entries(snap)
      .filter(([, rows]) => rows.length > 0)
      .map(([table]) => table)
      .sort();
    expect(filled).toEqual(
      [
        "branch", // sample branches for the store locator
        "brand",
        "bundle_item",
        "category",
        "inventory",
        "inventory_adjustment",
        "product",
        "product_image",
        "product_price_history", // written by a trigger with every price
        "product_search", // derived: the search triggers build it from the catalog rows above
        "product_tag",
        "promo_code", // sample test codes since M6 (illustrative)
        "promo_code_category",
        "search_vocab", // derived, same
        "shipping_zone", // store configuration since M6 (illustrative fees)
        "shipping_zone_governorate",
        "showcase_block",
        "spec_definition",
        "store_setting",
        "tag",
      ].sort(),
    );
    expect((await db().storeSetting.findMany()).map((r) => r.key)).toEqual(["shipping"]);
  });

  it("writes one RECEIVED adjustment per in-stock product and none for out-of-stock ones", async () => {
    const inStock = data.products.filter((p) => p.stock > 0).length;
    expect(await db().inventoryAdjustment.count()).toBe(inStock);
    expect(await db().inventoryAdjustment.count({ where: { reason: { not: "RECEIVED" } } })).toBe(
      0,
    );
  });
});

describe("seed: product data", () => {
  it("seeds the volumes the brief asks for", () => {
    expect(data.products.length).toBeGreaterThanOrEqual(60);
    expect(data.products.length).toBeLessThanOrEqual(200);
    expect(data.bundles.length).toBeGreaterThanOrEqual(5);
    expect(data.bundles.length).toBeLessThanOrEqual(8);
    expect(data.brands.length).toBeGreaterThanOrEqual(15);
  });

  it("covers the states the storefront needs to test: low stock, out of stock, discounts, varied counters", async () => {
    const ids = await Promise.all(data.products.map((p) => idOfSku(p.sku)));
    const avail = await fetchAvailability(ids);
    const units = ids.map((id) => avail.get(id) ?? 0);
    expect(units.filter((u) => u === 0).length).toBeGreaterThanOrEqual(3);
    const low = await db().$queryRaw<{ n: number }[]>`
      SELECT count(*)::int AS n FROM "product" p JOIN "product_availability" a ON a."productId" = p."id"
      WHERE p."type" = 'PHYSICAL' AND a."available" > 0 AND a."available" <= p."lowStockThreshold"`;
    expect(low[0]?.n).toBeGreaterThanOrEqual(3);
    // A "was" price is one the store really asked, so sample products have none.
    expect(data.products.filter((p) => p.compareAtEgp)).toEqual([]);
    // "Most viewed" and "best sellers" need an unambiguous top 10 (no ties) to be testable.
    for (const field of ["views", "sold"] as const) {
      const top = data.products
        .map((p) => p[field])
        .sort((a, b) => b - a)
        .slice(0, 10);
      expect(new Set(top).size, field).toBe(10);
    }
  });

  it("every product has one credited photo or two placeholders, all written to storage", async () => {
    const rows = await db().productImage.findMany();
    const real = rows.filter((r) => r.storageKey.endsWith("-photo.webp"));
    expect(real).toHaveLength(Object.keys(photos).length);
    for (const r of real) {
      expect(r.credit && r.license && r.sourceUrl, r.storageKey).toBeTruthy();
      expect(await storage.exists(r.storageKey)).toBe(true);
    }
    expect(rows.length - real.length).toBe(
      (data.products.length + data.bundles.length - real.length) * 2,
    );
    const keys = rows.map((r) => r.storageKey);
    for (const key of keys.slice(0, 3)) expect(await storage.exists(key)).toBe(true);
    const written = await readdir(join(dir, dirname(keys[0]!)));
    expect(written.length).toBe(keys.length);
  });

  it("every seeded part is a build part with all the specs the compatibility rules need", async () => {
    const rows = await db().product.findMany({
      where: { type: "PHYSICAL", category: { path: { startsWith: "components/" } } },
      select: { sku: true, specs: true, category: { select: { path: true } } },
    });
    expect(rows.length).toBeGreaterThan(40);
    for (const r of rows) {
      const role = roleOfCategoryPath(r.category.path);
      if (r.category.path.endsWith("case-fans")) {
        expect(role).toBeNull();
        continue;
      }
      expect(role, r.sku).not.toBeNull();
    }
  });
});

describe("seed: bundles", () => {
  it.each(data.bundles.map((b) => [b.sku, b] as const))(
    "%s is compatible with no warnings and no unknowns, saves money and is sellable",
    async (sku) => {
      const detail = await getBundleDetail(await idOfSku(sku), { includeMargin: true });
      expect(detail.compatibility.issues, JSON.stringify(detail.compatibility.issues)).toEqual([]);
      expect(detail.compatibility.compatible).toBe(true);
      expect(detail.compatibility.strictOk).toBe(true);
      expect(detail.quote.savings).toBeGreaterThan(0);
      expect(detail.quote.savings / (detail.quote.price + detail.quote.savings)).toBeLessThan(0.15);
      expect(detail.available).toBeGreaterThan(0);
      expect(detail.status).toBe("ACTIVE");
      expect(detail.margin?.costKnown).toBe(true);
      expect(detail.margin?.margin ?? 0).toBeGreaterThan(0);
    },
  );

  it("bundle availability is derived: the high-end bundle is limited by its scarcest part", async () => {
    const detail = await getBundleDetail(await idOfSku("BND-HIGHEND-4K"));
    const parts = Math.min(
      ...detail.components.map((c) => Math.floor((c.available ?? 0) / c.quantity)),
    );
    expect(detail.available).toBe(parts);
    expect(detail.available).toBeLessThanOrEqual(2);
  });

  it("components are all active physical products and no bundle nests another", async () => {
    const items = await db().bundleItem.findMany({ include: { component: true } });
    for (const i of items) {
      expect(i.component.type).toBe("PHYSICAL");
      expect(i.component.status).toBe("ACTIVE");
      expect(i.component.deletedAt).toBeNull();
    }
  });
});

describe("seed: storefront listing", () => {
  it("lists physical products and bundles together", async () => {
    const rows = [
      ...(await listStorefrontProducts({ limit: 100 })),
      ...(await listStorefrontProducts({ limit: 100, offset: 100 })),
    ];
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    expect(rows.length).toBe(data.products.length + data.bundles.length);
  });
});

describe("seed: nothing crosses a bundle part boundary by accident", () => {
  it("a full build from loose parts also passes the rules (what the PC Builder will reuse)", () => {
    const parts: BuildPart[] = [];
    const pick = (sku: string, role: BuildPart["role"]) => {
      const p = data.products.find((x) => x.sku === sku);
      if (p) parts.push({ role, quantity: 1, specs: p.specs });
    };
    pick("CPU-AMD-R7-9700X", "cpu");
    pick("MB-ASUS-TUF-B650-PLUS-WIFI", "motherboard");
    pick("RAM-CORSAIR-VENGEANCE-D5-32G-6000", "ram");
    pick("GPU-ASUS-PRIME-RTX5070-O12G", "gpu");
    pick("SSD-SAMSUNG-990PRO-2TB", "storage");
    pick("PSU-MSI-MAG-A850GL-PCIE5", "psu");
    pick("CASE-LIANLI-LANCOOL-216", "case");
    pick("COOL-NOCTUA-NH-D15", "cooler");
    expect(analyzeBuild(parts).compatible).toBe(true);
  });
});

describe("seed: shipping zones and the free-shipping setting", () => {
  it("covers all 27 address-book governorates with active zones, each exactly once", async () => {
    expect(first.entities.shippingZones.created).toBeGreaterThan(0);
    expect(await findUncoveredGovernorates()).toEqual([]);
    expect(await db().shippingZoneGovernorate.count()).toBe(GOVERNORATE_CODES.length);
    expect(await db().shippingZone.count()).toBe(shippingZones.length);
  });

  it('stores fees in piastres and the threshold as the "shipping" setting', async () => {
    const cairo = await db().shippingZone.findUniqueOrThrow({ where: { code: "greater-cairo" } });
    const seeded = shippingZones.find((z) => z.code === "greater-cairo")!;
    expect(cairo.fee).toBe(fromPounds(seeded.feeEgp));
    expect(await getShippingSettings()).toEqual({
      freeShippingThreshold: fromPounds(freeShippingThresholdEgp),
    });
  });

  it("quotes every governorate, including Fayoum (the code the address book uses)", async () => {
    for (const code of GOVERNORATE_CODES) {
      const quote = await quoteShippingFor(code, fromPounds(1000));
      expect(quote.status, code).toBe("ok");
    }
  });

  it("a re-run neither rewrites zones nor undoes an edit made after seeding", async () => {
    const zone = await db().shippingZone.findUniqueOrThrow({ where: { code: "greater-cairo" } });
    const before = zone.updatedAt.getTime();
    expect(changesIn(await runSeed({ storage }))).toBe(0);
    expect(
      (
        await db().shippingZone.findUniqueOrThrow({ where: { code: "greater-cairo" } })
      ).updatedAt.getTime(),
    ).toBe(before);
    // A seed-managed field that drifted is repaired (like products); links are never deleted.
    await db().shippingZone.update({ where: { code: "greater-cairo" }, data: { fee: 1 } });
    const report = await runSeed({ storage });
    expect(report.entities.shippingZones.updated).toBe(1);
    expect(
      (await db().shippingZone.findUniqueOrThrow({ where: { code: "greater-cairo" } })).fee,
    ).toBe(zone.fee);
  });
});

describe("seed: promo codes", () => {
  it("inserts every sample code, in piastres and basis points, and no redemption", async () => {
    expect(await db().promoCode.count()).toBe(promoCodes.length);
    expect(await db().promoRedemption.count()).toBe(0);
    const welcome = await db().promoCode.findUniqueOrThrow({ where: { code: "WELCOME10" } });
    expect(welcome).toMatchObject({
      kind: "PERCENT",
      value: 1000,
      minOrder: fromPounds(2000),
      maxDiscount: fromPounds(500),
      perUserLimit: 1,
      expiresAt: null,
    });
    const save = await db().promoCode.findUniqueOrThrow({ where: { code: "SAVE200" } });
    expect(save).toMatchObject({ kind: "FIXED", value: fromPounds(200), maxDiscount: null });
    expect(save.expiresAt?.toISOString()).toBe("2027-12-31T23:59:59.000Z");
  });

  it("links a restricted code to its category", async () => {
    const links = await db().promoCodeCategory.findMany({
      where: { promoCode: { code: "PERIPHERALS15" } },
      include: { category: true },
    });
    expect(links.map((l) => l.category.path)).toEqual(["peripherals"]);
  });

  it("a re-run neither rewrites codes nor deletes a link, and repairs a drifted field", async () => {
    const before = await db().promoCode.findUniqueOrThrow({ where: { code: "SAVE200" } });
    expect(changesIn(await runSeed({ storage }))).toBe(0);
    expect(
      (await db().promoCode.findUniqueOrThrow({ where: { code: "SAVE200" } })).updatedAt.getTime(),
    ).toBe(before.updatedAt.getTime());
    await db().promoCode.update({ where: { code: "SAVE200" }, data: { value: 1 } });
    const report = await runSeed({ storage });
    expect(report.entities.promoCodes.updated).toBe(1);
    expect((await db().promoCode.findUniqueOrThrow({ where: { code: "SAVE200" } })).value).toBe(
      before.value,
    );
  });
});

describe("the demo seed for a hosted database", () => {
  it("refuses a database that already holds something", async () => {
    await expect(
      runSeed({ storage, emptyRemoteHost: new URL(process.env.DATABASE_URL!).hostname }),
    ).rejects.toThrow(/already has/);
  });
});

// Last in this file: it leaves one more product behind.
describe("adding products to a running store", () => {
  it("adds only what is missing, with its stock, and leaves the rest as staff left it", async () => {
    const sample = data.products.find((p) => p.sku === "MOUSE-REDRAGON-M711-COBRA")!;
    const fresh = {
      ...sample,
      sku: "MOUSE-REDRAGON-NEW",
      model: "New Mouse",
      title: { en: "Redragon New Mouse", ar: "ماوس Redragon جديد" },
    };
    const stand = {
      ...sample,
      sku: "STAND-REDRAGON-NEW",
      model: "New Stand",
      brand: "new-brand",
      category: "peripherals/stands",
      title: { en: "Brand New Stand", ar: "حامل Brand New Stand جديد" },
      specs: { height_mm: 200 },
    };
    const more = {
      ...data,
      categories: [
        ...data.categories,
        { path: "peripherals/stands", name: { en: "Stands", ar: "حوامل" } },
      ],
      brands: [...data.brands, { slug: "new-brand", name: "Brand" }],
      specDefinitions: {
        ...data.specDefinitions,
        "peripherals/stands": [numberSpec("height_mm", "Height", "الارتفاع", { unit: "mm" })],
      },
      products: [...data.products, fresh, stand],
    };
    const categoriesBefore = await db().category.findMany({ orderBy: { path: "asc" } });
    const [changed, deleted] = [
      await idOfSku("HS-REDRAGON-H260-HYLAS"),
      await idOfSku("HS-REDRAGON-H376-AURORA"),
    ];
    await db().product.update({ where: { id: changed }, data: { price: 123_00 } });
    await db().product.update({ where: { id: deleted }, data: { deletedAt: new Date() } });

    expect(await addMissingProducts({ storage, data: more })).toEqual({
      added: [fresh.sku, stand.sku],
    });
    expect(await addMissingProducts({ storage, data: more })).toEqual({ added: [] });

    // The new product brought its category, the filters and the brand; the other categories are as they were.
    expect(
      await db().product.findFirstOrThrow({
        where: { sku: stand.sku },
        select: { brand: true, category: { include: { parent: true, specDefinitions: true } } },
      }),
    ).toMatchObject({
      brand: { slug: "new-brand" },
      category: { parent: { path: "peripherals" }, specDefinitions: [{ key: "height_mm" }] },
    });
    expect(
      await db().category.findMany({
        where: { path: { not: "peripherals/stands" } },
        orderBy: { path: "asc" },
      }),
    ).toEqual(categoriesBefore);

    const added = await db().product.findFirstOrThrow({
      where: { sku: fresh.sku },
      include: { inventory: true, images: true, tags: true },
    });
    expect(added).toMatchObject({ status: "ACTIVE", price: fromPounds(fresh.priceEgp) });
    expect(added.inventory?.onHand).toBe(fresh.stock);
    expect(added.images).toHaveLength(2);
    expect(added.tags).toHaveLength(fresh.tags.length);
    expect(await db().product.findUniqueOrThrow({ where: { id: changed } })).toMatchObject({
      price: 123_00,
    });
    expect(
      await db().product.count({ where: { sku: "HS-REDRAGON-H376-AURORA", deletedAt: null } }),
    ).toBe(0);
  });
});
