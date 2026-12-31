import type { Category } from "@/generated/prisma/client";
import type { ProductStatus, ProductType } from "@/generated/prisma/enums";
import { getDb } from "@/server/db";

export const db = () => getDb();

/** Wipes every table. Refuses to run unless connected to a `*_test` database (a third line of defense). */
export async function resetData(): Promise<void> {
  const client = db();
  const name = (await client.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`)[0]
    ?.name;
  if (!name?.endsWith("_test"))
    throw new Error(`resetData refused: connected to "${name}", not a _test database`);
  const tables = await client.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE '\\_prisma%'`;
  const list = tables.map((t) => `"${t.tablename}"`).join(", ");
  await client.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
  // Tests place many orders for one person in a moment; the limits against robots have a test file of their own (ADR 0063).
  await client.storeSetting.create({
    data: {
      key: "protection",
      value: { openOrders: 100_000, newPerHour: 100_000, newCustomerMax: null },
    },
  });
}

// --- Order ids for tests that exercise stock and promo code without placing real orders -----------------------------
// `stock_reservation`, `inventory_adjustment` and `promo_redemption` have a foreign key to the order table, so a
// test that used to make up an order id needs a real row. `seedOrderPool` inserts a pool of minimal, valid orders in ONE
// statement (the deferred totals check runs at commit), and `poolOrderId()` hands out one id per call. Opt in per file
// (`beforeEach(async () => { await resetData(); await seedOrderPool(); })`): suites that assert "no orders" must not call it.
let orderPool: string[] = [];

export async function seedOrderPool(count = 250): Promise<void> {
  const rows = await db().$queryRaw<{ id: string }[]>`
    WITH o AS (
      INSERT INTO "customer_order" ("id", "customerName", "customerEmail", "customerPhone", "locale", "paymentMethod",
        "shipName", "shipPhone", "shipGovernorate", "shipCity", "shipArea", "shipStreet", "shipBuilding",
        "shippingZoneCode", "shippingBaseFee", "shippingFee", "shippingWaived", "etaMinDays", "etaMaxDays",
        "subtotal", "promoDiscount", "total", "vatTotal", "termsVersion", "termsAcceptedAt", "placedAt", "createdAt", "updatedAt")
      SELECT gen_random_uuid(), 'Test Buyer', 'buyer@example.test', '+201012345678', 'en', 'COD',
        'Test Buyer', '+201012345678', 'cairo', 'c', 'a', 's', '1',
        'zone', 0, 0, false, 1, 2,
        100, 0, 100, 0, 'test', now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC'
      FROM generate_series(1, ${count}) RETURNING "id"
    ), i AS (
      INSERT INTO "order_item" ("id", "orderId", "type", "sku", "titleEn", "titleAr", "quantity", "unitPrice", "lineSubtotal",
        "promoShare", "lineTotal", "vatAmount", "warrantyMonths", "sortOrder")
      SELECT gen_random_uuid(), o."id", 'PHYSICAL', 'SKU', 'T', 'ت', 1, 100, 100, 0, 100, 0, 0, 0 FROM o RETURNING "id"
    ), c AS (
      INSERT INTO "order_item_component" ("id", "orderItemId", "sku", "titleEn", "titleAr", "quantity", "allocatedSubtotal",
        "promoShare", "allocatedTotal", "vatAmount", "warrantyMonths", "sortOrder")
      SELECT gen_random_uuid(), i."id", 'SKU', 'T', 'ت', 1, 100, 0, 100, 0, 0, 0 FROM i RETURNING "id"
    )
    SELECT "id" FROM o`;
  orderPool = rows.map((r) => r.id);
}

export function poolOrderId(): string {
  const id = orderPool.pop();
  if (!id)
    throw new Error("order pool is empty: call seedOrderPool() in beforeEach (or raise its count)");
  return id;
}

let counter = 0;
export const unique = (): number => ++counter;

/** Creates the category chain for `path` ("components/cpus") and returns the leaf. Reuses existing segments. */
export async function makeCategory(path = "components/cpus") {
  const parts = path.split("/");
  let parentId: string | null = null;
  let acc = "";
  let leaf: Category | null = null;
  for (const [i, slug] of parts.entries()) {
    acc = acc ? `${acc}/${slug}` : slug;
    // upsert is atomic (INSERT ... ON CONFLICT), so concurrent callers creating the same chain cannot collide.
    leaf = await db().category.upsert({
      where: { path: acc },
      update: {},
      create: { slug, path: acc, depth: i + 1, parentId, nameEn: slug, nameAr: `${slug}-ar` },
    });
    parentId = leaf.id;
  }
  if (!leaf) throw new Error("empty path");
  return leaf;
}

export async function makeBrand(slug = `brand-${unique()}`) {
  return db().brand.create({ data: { slug, nameEn: slug } });
}

export type ProductOptions = {
  type?: ProductType;
  status?: ProductStatus;
  price?: number | null;
  cost?: number | null;
  compareAtPrice?: number | null;
  /** Stock on hand for a PHYSICAL product. Omit for no inventory row. */
  onHand?: number;
  slug?: string;
  sku?: string;
  categoryPath?: string;
  specs?: Record<string, unknown>;
  deletedAt?: Date | null;
  lowStockThreshold?: number;
};

export async function makeProduct(options: ProductOptions = {}) {
  const n = unique();
  const category = await makeCategory(options.categoryPath);
  const product = await db().product.create({
    data: {
      type: options.type ?? "PHYSICAL",
      status: options.status ?? "ACTIVE",
      slug: options.slug ?? `product-${n}`,
      sku: options.sku ?? `SKU-${n}`,
      categoryId: category.id,
      titleEn: `Product ${n}`,
      titleAr: `منتج ${n}`,
      price: options.price === undefined ? 1_000_00 : options.price,
      cost: options.cost ?? null,
      compareAtPrice: options.compareAtPrice ?? null,
      specs: (options.specs ?? {}) as object,
      deletedAt: options.deletedAt ?? null,
      lowStockThreshold: options.lowStockThreshold ?? 3,
    },
  });
  if (options.onHand !== undefined && (options.type ?? "PHYSICAL") === "PHYSICAL") {
    await db().inventory.create({ data: { productId: product.id, onHand: options.onHand } });
  }
  return product;
}

export type BundleOptions = {
  components: { product: { id: string }; quantity?: number }[];
  mode?: "FIXED" | "DISCOUNT_PERCENT" | "DISCOUNT_FIXED";
  price?: number;
  bps?: number;
  amount?: number;
  status?: ProductStatus;
};

export async function makeBundle(options: BundleOptions) {
  const n = unique();
  const category = await makeCategory("pc-bundles/gaming-pcs");
  const mode = options.mode ?? "FIXED";
  const bundle = await db().product.create({
    data: {
      type: "BUNDLE",
      status: options.status ?? "ACTIVE",
      slug: `bundle-${n}`,
      sku: `BND-${n}`,
      categoryId: category.id,
      titleEn: `Bundle ${n}`,
      titleAr: `تجميعة ${n}`,
      bundlePricingMode: mode,
      price: mode === "FIXED" ? (options.price ?? 1_000_00) : null,
      bundleDiscountBps: mode === "DISCOUNT_PERCENT" ? (options.bps ?? 0) : null,
      bundleDiscountAmount: mode === "DISCOUNT_FIXED" ? (options.amount ?? 0) : null,
    },
  });
  for (const [i, c] of options.components.entries()) {
    await db().bundleItem.create({
      data: {
        bundleId: bundle.id,
        componentId: c.product.id,
        quantity: c.quantity ?? 1,
        sortOrder: i,
      },
    });
  }
  return bundle;
}

export async function makeReservation(input: {
  productId: string;
  quantity: number;
  /** Milliseconds from now until it expires (negative = already expired). */
  expiresInMs: number;
  status?: "ACTIVE" | "CONVERTED" | "RELEASED" | "EXPIRED";
  orderId?: string;
}) {
  const status = input.status ?? "ACTIVE";
  return db().stockReservation.create({
    data: {
      productId: input.productId,
      quantity: input.quantity,
      status,
      expiresAt: new Date(Date.now() + input.expiresInMs),
      orderId: input.orderId ?? poolOrderId(),
      resolvedAt: status === "ACTIVE" ? null : new Date(),
    },
  });
}

export async function onHandOf(productId: string): Promise<number> {
  return (await db().inventory.findUnique({ where: { productId } }))?.onHand ?? 0;
}

/** All text a database error carries (Prisma wraps the driver error; the constraint name can be in message or meta). */
export function errorText(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const withMeta = err as Error & { meta?: unknown; cause?: unknown };
  return [err.message, JSON.stringify(withMeta.meta ?? ""), errorText(withMeta.cause ?? "")].join(
    " | ",
  );
}

/** Asserts a promise rejects with a database error mentioning `pattern` (a constraint, trigger or message). */
export async function expectDbError(promise: Promise<unknown>, pattern: RegExp): Promise<void> {
  let caught: unknown;
  try {
    await promise;
  } catch (err) {
    caught = err;
  }
  if (caught === undefined)
    throw new Error(`expected a database error matching ${pattern}, but the statement succeeded`);
  const text = errorText(caught);
  if (!pattern.test(text))
    throw new Error(`expected a database error matching ${pattern}, got: ${text.slice(0, 500)}`);
}
