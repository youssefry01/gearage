import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";
import { utc } from "@/server/repositories/inventory.repository";
import { VISIBLE_PRODUCT } from "./visibility";

type Db = Tx | ReturnType<typeof getDb>;

/** A product exactly as the cart needs it, read fresh: price and stock come from the same views the listings use. */
export type CartProductRow = {
  productId: string;
  type: "PHYSICAL" | "BUNDLE" | "GIFT_CARD" | "DIGITAL";
  slug: string;
  categoryPath: string;
  titleEn: string;
  titleAr: string;
  brandNameEn: string | null;
  brandNameAr: string | null;
  imageKey: string | null;
  imageAltEn: string | null;
  imageAltAr: string | null;
  visible: boolean;
  effectivePrice: number;
  listTotal: number;
  compareAtPrice: number | null;
  available: number | null;
  lowStockThreshold: number;
};

/**
 * One statement for any number of products (no N+1). Unlike the listing, it does NOT filter by visibility: a product
 * that was hidden since it was added must still come back so the cart can say "no longer available". Ids that do not
 * exist simply have no row. Soft-deleted products are returned too (visible = false).
 */
export async function findCartProducts(
  productIds: readonly string[],
  db: Db = getDb(),
): Promise<CartProductRow[]> {
  if (productIds.length === 0) return [];
  return db.$queryRaw<CartProductRow[]>`
    SELECT p."id" AS "productId", p."type", p."slug", cat."path" AS "categoryPath", p."titleEn", p."titleAr",
           b."nameEn" AS "brandNameEn", b."nameAr" AS "brandNameAr",
           img."storageKey" AS "imageKey", img."altEn" AS "imageAltEn", img."altAr" AS "imageAltAr",
           (${VISIBLE_PRODUCT}) AS "visible",
           pr."effectivePrice"::int AS "effectivePrice", pr."listTotal"::int AS "listTotal",
           p."compareAtPrice", av."available"::int AS "available", p."lowStockThreshold"
    FROM "product" p
    JOIN "category" cat ON cat."id" = p."categoryId"
    JOIN "product_pricing" pr ON pr."productId" = p."id"
    JOIN "product_availability" av ON av."productId" = p."id"
    LEFT JOIN "brand" b ON b."id" = p."brandId"
    LEFT JOIN LATERAL (
      SELECT i."storageKey", i."altEn", i."altAr" FROM "product_image" i
      WHERE i."productId" = p."id" ORDER BY i."sortOrder", i."id" LIMIT 1) img ON TRUE
    WHERE p."id" = ANY(${[...productIds]}::uuid[])`;
}

export type CartItemRow = {
  productId: string;
  quantity: number;
  seenPrice: number | null;
};

/**
 * Makes sure the person has a cart and locks its row for the rest of the transaction. All cart writes of one person
 * go through this, so the 50-line limit (a check across rows) and "add" (read, then write) hold under concurrent
 * requests; other people's carts are not affected. Returns the cart id.
 */
export async function lockCart(userId: string, now: Date, tx: Tx): Promise<string> {
  await tx.$executeRaw`
    INSERT INTO "cart" ("id", "userId", "createdAt", "updatedAt")
    VALUES (${crypto.randomUUID()}::uuid, ${userId}::uuid, ${utc(now)}, ${utc(now)})
    ON CONFLICT ("userId") DO NOTHING`;
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "cart" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
  const id = rows[0]?.id;
  if (!id) throw new Error("cart row missing after insert");
  return id;
}

/** Oldest line first (id last, so the order is total and the page does not jump around). */
export async function listItems(cartId: string, db: Db = getDb()): Promise<CartItemRow[]> {
  return db.$queryRaw<CartItemRow[]>`
    SELECT "productId", "quantity", "seenPrice" FROM "cart_item"
    WHERE "cartId" = ${cartId}::uuid ORDER BY "createdAt", "id"`;
}

/** The lines of a person's cart, or none when they have no cart yet. Scoped by the owner's id. */
export async function listItemsForUser(userId: string, db: Db = getDb()): Promise<CartItemRow[]> {
  return db.$queryRaw<CartItemRow[]>`
    SELECT ci."productId", ci."quantity", ci."seenPrice" FROM "cart_item" ci
    JOIN "cart" c ON c."id" = ci."cartId"
    WHERE c."userId" = ${userId}::uuid ORDER BY ci."createdAt", ci."id"`;
}

/** Units in a person's cart as stored (the header badge). */
export async function countUnitsForUser(userId: string, db: Db = getDb()): Promise<number> {
  const rows = await db.$queryRaw<{ n: number }[]>`
    SELECT COALESCE(SUM(ci."quantity"), 0)::int AS n FROM "cart_item" ci
    JOIN "cart" c ON c."id" = ci."cartId" WHERE c."userId" = ${userId}::uuid`;
  return rows[0]?.n ?? 0;
}

export async function countItems(cartId: string, tx: Tx): Promise<number> {
  const rows = await tx.$queryRaw<{ n: number }[]>`
    SELECT COUNT(*)::int AS n FROM "cart_item" WHERE "cartId" = ${cartId}::uuid`;
  return rows[0]?.n ?? 0;
}

export async function getItem(
  cartId: string,
  productId: string,
  tx: Tx,
): Promise<CartItemRow | null> {
  const rows = await tx.$queryRaw<CartItemRow[]>`
    SELECT "productId", "quantity", "seenPrice" FROM "cart_item"
    WHERE "cartId" = ${cartId}::uuid AND "productId" = ${productId}::uuid`;
  return rows[0] ?? null;
}

/** Creates the line or replaces its quantity (and, when given, its seen price). Touches the cart's updatedAt. */
export async function upsertItem(
  cartId: string,
  item: CartItemRow,
  now: Date,
  tx: Tx,
): Promise<void> {
  await tx.$executeRaw`
    INSERT INTO "cart_item" ("id", "cartId", "productId", "quantity", "seenPrice", "createdAt", "updatedAt")
    VALUES (${crypto.randomUUID()}::uuid, ${cartId}::uuid, ${item.productId}::uuid, ${item.quantity},
            ${item.seenPrice}, ${utc(now)}, ${utc(now)})
    ON CONFLICT ("cartId", "productId") DO UPDATE
      SET "quantity" = EXCLUDED."quantity", "seenPrice" = EXCLUDED."seenPrice", "updatedAt" = EXCLUDED."updatedAt"`;
  await touchCart(cartId, now, tx);
}

export async function deleteItem(
  cartId: string,
  productId: string,
  now: Date,
  tx: Tx,
): Promise<boolean> {
  const n = await tx.$executeRaw`
    DELETE FROM "cart_item" WHERE "cartId" = ${cartId}::uuid AND "productId" = ${productId}::uuid`;
  if (n > 0) await touchCart(cartId, now, tx);
  return n > 0;
}

export async function clearItems(cartId: string, now: Date, tx: Tx): Promise<void> {
  await tx.$executeRaw`DELETE FROM "cart_item" WHERE "cartId" = ${cartId}::uuid`;
  await touchCart(cartId, now, tx);
}

async function touchCart(cartId: string, now: Date, tx: Tx): Promise<void> {
  await tx.$executeRaw`UPDATE "cart" SET "updatedAt" = ${utc(now)} WHERE "id" = ${cartId}::uuid`;
}

/** Which of these ids are real products (any status). The merge uses it to drop ids that never existed. */
export async function existingProductIds(
  productIds: readonly string[],
  db: Db = getDb(),
): Promise<Set<string>> {
  if (productIds.length === 0) return new Set();
  const rows = await db.$queryRaw<{ id: string }[]>(
    Prisma.sql`SELECT "id" FROM "product" WHERE "id" = ANY(${[...productIds]}::uuid[])`,
  );
  return new Set(rows.map((r) => r.id));
}
