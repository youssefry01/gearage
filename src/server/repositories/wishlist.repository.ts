import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";
import { VISIBLE_PRODUCT } from "@/server/repositories/visibility";

export { lockOwner } from "@/server/repositories/address.repository";

type Db = Tx | ReturnType<typeof getDb>;

/**
 * Wishlist and stock-alert reads and writes (M8a-2b, ADR 0042). Every query that belongs to a person is scoped by that
 * person's id, so a product id alone can never reach another account's rows.
 */

// --- Products -------------------------------------------------------------------------------------------------

/** Whether a shopper may see this product (the one shared visibility rule), and how many units are sellable now. */
export async function visibleProduct(
  productId: string,
  db: Db = getDb(),
): Promise<{ id: string; available: number | null } | null> {
  const rows = await db.$queryRaw<{ id: string; available: bigint | null }[]>(Prisma.sql`
    SELECT p."id", av."available"
    FROM "product" p
    JOIN "category" cat ON cat."id" = p."categoryId"
    JOIN "product_availability" av ON av."productId" = p."id"
    LEFT JOIN "brand" b ON b."id" = p."brandId"
    WHERE p."id" = ${productId}::uuid AND ${VISIBLE_PRODUCT}`);
  const row = rows[0];
  return row
    ? { id: row.id, available: row.available === null ? null : Number(row.available) }
    : null;
}

// --- Wishlist -------------------------------------------------------------------------------------------------

export async function countWishlist(userId: string, db: Db = getDb()): Promise<number> {
  return db.wishlistItem.count({ where: { userId } });
}

/** True when a row was added (false: it was already saved). */
export async function insertWishlistItem(
  userId: string,
  productId: string,
  now: Date,
  db: Db = getDb(),
): Promise<boolean> {
  const { count } = await db.wishlistItem.createMany({
    data: [{ userId, productId, createdAt: now }],
    skipDuplicates: true,
  });
  return count === 1;
}

/** True when a row was removed. */
export async function deleteWishlistItem(
  userId: string,
  productId: string,
  db: Db = getDb(),
): Promise<boolean> {
  const { count } = await db.wishlistItem.deleteMany({ where: { userId, productId } });
  return count === 1;
}

/** Every saved product id (at most MAX_WISHLIST rows): what the hearts need. */
export async function listWishlistProductIds(userId: string, db: Db = getDb()): Promise<string[]> {
  const rows = await db.wishlistItem.findMany({
    where: { userId },
    select: { productId: true },
    orderBy: [{ createdAt: "desc" }, { productId: "asc" }],
  });
  return rows.map((r) => r.productId);
}

export type WishlistRow = {
  productId: string;
  slug: string;
  titleEn: string;
  titleAr: string;
  /** False once the product was archived, deleted or hidden: the row stays so the person can still remove it. */
  visible: boolean;
  savedAt: Date;
};

/** One page of the wishlist, newest first, in ONE statement however many rows (no query per product). */
export async function listWishlistPage(
  userId: string,
  limit: number,
  offset: number,
  db: Db = getDb(),
): Promise<WishlistRow[]> {
  return db.$queryRaw<WishlistRow[]>(Prisma.sql`
    SELECT w."productId", p."slug", p."titleEn", p."titleAr", w."createdAt" AS "savedAt",
           (${VISIBLE_PRODUCT}) AS "visible"
    FROM "wishlist_item" w
    JOIN "product" p ON p."id" = w."productId"
    JOIN "category" cat ON cat."id" = p."categoryId"
    LEFT JOIN "brand" b ON b."id" = p."brandId"
    WHERE w."userId" = ${userId}::uuid
    ORDER BY w."createdAt" DESC, w."productId" ASC
    LIMIT ${limit} OFFSET ${offset}`);
}

// --- Stock alerts ---------------------------------------------------------------------------------------------

export async function countWaitingAlerts(userId: string, db: Db = getDb()): Promise<number> {
  return db.stockAlert.count({ where: { userId, notifiedAt: null } });
}

export async function findAlert(
  userId: string,
  productId: string,
  db: Db = getDb(),
): Promise<{ id: string; notifiedAt: Date | null } | null> {
  return db.stockAlert.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true, notifiedAt: true },
  });
}

/** Starts a waiting alert: a new row, or the finished one for this product reopened (same row, so one per person and product). */
export async function openAlert(
  userId: string,
  productId: string,
  locale: string,
  now: Date,
  db: Db = getDb(),
): Promise<void> {
  await db.stockAlert.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId, locale, createdAt: now },
    update: { locale, createdAt: now, notifiedAt: null },
  });
}

/** Removes the person's alert for a product, waiting or finished. True when a row was removed. */
export async function deleteAlert(
  userId: string,
  productId: string,
  db: Db = getDb(),
): Promise<boolean> {
  const { count } = await db.stockAlert.deleteMany({ where: { userId, productId } });
  return count === 1;
}

export async function listWaitingAlertProductIds(
  userId: string,
  db: Db = getDb(),
): Promise<string[]> {
  const rows = await db.stockAlert.findMany({
    where: { userId, notifiedAt: null },
    select: { productId: true },
    orderBy: [{ createdAt: "desc" }, { productId: "asc" }],
  });
  return rows.map((r) => r.productId);
}

export type AlertRow = {
  productId: string;
  slug: string;
  titleEn: string;
  titleAr: string;
  createdAt: Date;
  notifiedAt: Date | null;
};

/** The person's waiting alerts and the ones sent within the retention window, newest first, in one statement. */
export async function listAlerts(
  userId: string,
  limit: number,
  db: Db = getDb(),
): Promise<AlertRow[]> {
  return db.$queryRaw<AlertRow[]>(Prisma.sql`
    SELECT a."productId", p."slug", p."titleEn", p."titleAr", a."createdAt", a."notifiedAt"
    FROM "stock_alert" a
    JOIN "product" p ON p."id" = a."productId"
    WHERE a."userId" = ${userId}::uuid
    ORDER BY (a."notifiedAt" IS NULL) DESC, COALESCE(a."notifiedAt", a."createdAt") DESC, a."productId" ASC
    LIMIT ${limit}`);
}

// --- The alert job --------------------------------------------------------------------------------------------

/** Products that have a waiting alert and are visible and sellable right now. Bounded; the job works through them in id order. */
export async function productsReadyToAlert(limit: number, db: Db = getDb()): Promise<string[]> {
  const rows = await db.$queryRaw<{ productId: string }[]>(Prisma.sql`
    SELECT DISTINCT a."productId"
    FROM "stock_alert" a
    JOIN "product" p ON p."id" = a."productId"
    JOIN "category" cat ON cat."id" = p."categoryId"
    JOIN "product_availability" av ON av."productId" = p."id"
    LEFT JOIN "brand" b ON b."id" = p."brandId"
    WHERE a."notifiedAt" IS NULL AND av."available" > 0 AND ${VISIBLE_PRODUCT}
    ORDER BY a."productId"
    LIMIT ${limit}`);
  return rows.map((r) => r.productId);
}

export type DueAlert = {
  id: string;
  userId: string;
  email: string;
  locale: string;
  slug: string;
  titleEn: string;
  titleAr: string;
};

/**
 * Locks and returns up to `limit` waiting alerts of one product whose product is visible and in stock RIGHT NOW (read
 * inside the caller's transaction), oldest request first. SKIP LOCKED: a second overlapping run takes other rows or
 * none, never the same ones. Only verified accounts.
 */
export async function lockDueAlerts(productId: string, limit: number, db: Tx): Promise<DueAlert[]> {
  return db.$queryRaw<DueAlert[]>(Prisma.sql`
    SELECT a."id", a."userId", u."email", a."locale", p."slug", p."titleEn", p."titleAr"
    FROM "stock_alert" a
    JOIN "user" u ON u."id" = a."userId"
    JOIN "product" p ON p."id" = a."productId"
    JOIN "category" cat ON cat."id" = p."categoryId"
    JOIN "product_availability" av ON av."productId" = p."id"
    LEFT JOIN "brand" b ON b."id" = p."brandId"
    WHERE a."productId" = ${productId}::uuid AND a."notifiedAt" IS NULL AND u."emailVerified"
      AND av."available" > 0 AND ${VISIBLE_PRODUCT}
    ORDER BY a."createdAt" ASC, a."id" ASC
    LIMIT ${limit}
    FOR UPDATE OF a SKIP LOCKED`);
}

/**
 * Takes the product's slot for the window, atomically: true only when no batch for it went out within `intervalMs`
 * of `now`. Two overlapping runs cannot both get it (the second sees the first's row, or waits on it).
 */
export async function claimDispatchSlot(
  productId: string,
  now: Date,
  intervalMs: number,
  db: Tx,
): Promise<boolean> {
  const cutoff = new Date(now.getTime() - intervalMs);
  const rows = await db.$queryRaw<{ productId: string }[]>(Prisma.sql`
    INSERT INTO "stock_alert_dispatch" ("productId", "lastSentAt")
    VALUES (${productId}::uuid, ${now})
    ON CONFLICT ("productId") DO UPDATE SET "lastSentAt" = EXCLUDED."lastSentAt"
    WHERE "stock_alert_dispatch"."lastSentAt" <= ${cutoff}
    RETURNING "productId"`);
  return rows.length === 1;
}

export async function markAlertsNotified(ids: string[], now: Date, db: Tx): Promise<void> {
  if (ids.length === 0) return;
  await db.stockAlert.updateMany({
    where: { id: { in: ids }, notifiedAt: null },
    data: { notifiedAt: now },
  });
}

/** Deletes finished alerts and old dispatch marks. Returns the numbers removed. */
export async function pruneAlerts(
  before: Date,
  db: Db = getDb(),
): Promise<{ alerts: number; dispatches: number }> {
  const alerts = await db.stockAlert.deleteMany({ where: { notifiedAt: { lt: before } } });
  const dispatches = await db.stockAlertDispatch.deleteMany({
    where: { lastSentAt: { lt: before } },
  });
  return { alerts: alerts.count, dispatches: dispatches.count };
}
