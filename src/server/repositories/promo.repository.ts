import type { PromoDefinition, PromoUsage } from "@/domain/promo";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";
import { utc } from "@/server/repositories/inventory.repository";

type Db = Tx | ReturnType<typeof getDb>;

export type PromoRow = PromoDefinition & { id: string };

/** A code by its stored (upper-case) form, with the category paths it is restricted to. */
export async function findPromoByCode(code: string, db: Db = getDb()): Promise<PromoRow | null> {
  const row = await db.promoCode.findUnique({
    where: { code },
    include: { categories: { select: { category: { select: { path: true } } } } },
  });
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    kind: row.kind,
    value: row.value,
    minOrder: row.minOrder,
    maxDiscount: row.maxDiscount,
    startsAt: row.startsAt,
    expiresAt: row.expiresAt,
    usageLimit: row.usageLimit,
    perUserLimit: row.perUserLimit,
    isActive: row.isActive,
    categoryPaths: row.categories.map((c) => c.category.path).sort(),
  };
}

/**
 * Locks the code's row for the rest of the transaction and returns its id (null when there is no such code). Order
 * creation (M6b) takes this lock AFTER the inventory locks (ADR 0008, ascending product id) and before counting, so two
 * orders cannot both take the last use. Every transaction that locks both must take them in that order.
 */
export async function lockPromoByCode(code: string, tx: Tx): Promise<string | null> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "promo_code" WHERE "code" = ${code} FOR UPDATE`;
  return rows[0]?.id ?? null;
}

/**
 * Redemptions that count toward the limits: not released. `byUser` is null when the person is not known. One
 * statement; the partial counts use FILTER so the index on (promoCodeId, userId) serves both.
 */
export async function countRedemptions(
  promoCodeId: string,
  userId: string | null,
  db: Db = getDb(),
): Promise<PromoUsage> {
  const rows = await db.$queryRaw<{ total: number; byUser: number }[]>`
    SELECT COUNT(*) FILTER (WHERE "releasedAt" IS NULL)::int AS "total",
           COUNT(*) FILTER (WHERE "releasedAt" IS NULL AND "userId" = ${userId}::uuid)::int AS "byUser"
    FROM "promo_redemption" WHERE "promoCodeId" = ${promoCodeId}::uuid`;
  const row = rows[0];
  return { total: row?.total ?? 0, byUser: userId === null ? null : (row?.byUser ?? 0) };
}

export async function insertRedemption(
  input: { promoCodeId: string; userId: string | null; orderId: string; amount: number },
  now: Date,
  tx: Tx,
): Promise<void> {
  await tx.$executeRaw`
    INSERT INTO "promo_redemption" ("id", "promoCodeId", "userId", "orderId", "amount", "redeemedAt")
    VALUES (${crypto.randomUUID()}::uuid, ${input.promoCodeId}::uuid, ${input.userId}::uuid,
            ${input.orderId}::uuid, ${input.amount}, ${utc(now)})`;
}

/** Gives a use back (the order was cancelled or never paid). Returns whether a counted use was released. */
export async function releaseRedemption(orderId: string, now: Date, tx: Tx): Promise<boolean> {
  const n = await tx.$executeRaw`
    UPDATE "promo_redemption" SET "releasedAt" = ${utc(now)}
    WHERE "orderId" = ${orderId}::uuid AND "releasedAt" IS NULL`;
  return n > 0;
}
