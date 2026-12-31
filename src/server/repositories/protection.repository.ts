import { Prisma } from "@/generated/prisma/client";
import type { getDb } from "@/server/db";
import { utc } from "@/server/repositories/inventory.repository";

type Tx = Pick<ReturnType<typeof getDb>, "$queryRaw" | "$executeRaw" | "user">;

/** An order nobody has paid for that still keeps items from others. */
const OPEN = Prisma.sql`o."status" IN ('PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED') AND o."paymentStatus" IN ('UNPAID', 'AWAITING')`;
/** Someone who has paid or received an order. */
const known = (userId: Prisma.Sql) => Prisma.sql`EXISTS (
  SELECT 1 FROM "customer_order" k WHERE k."userId" = ${userId} AND (k."status" = 'DELIVERED' OR k."paymentStatus" = 'PAID'))`;

/**
 * Lets one order of a new customer through at a time, until its transaction ends, so that many at the same moment cannot all see
 * a free place.
 */
export const lockNewCustomerOrders = (tx: Tx) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('orders.new-customers'))`;

export async function isKnownCustomer(tx: Tx, userId: string): Promise<boolean> {
  const rows = await tx.$queryRaw<{ known: boolean }[]>`
    SELECT ${known(Prisma.sql`${userId}::uuid`)} AS "known"`;
  return rows[0]?.known ?? false;
}

export async function countOpenOrders(tx: Tx, userId: string, phone: string | null) {
  const rows = await tx.$queryRaw<{ customer: number; phone: number; waiting: number }[]>`
    SELECT count(*) FILTER (WHERE o."userId" = ${userId}::uuid)::int AS "customer",
           count(*) FILTER (WHERE o."shipPhone" = ${phone})::int AS "phone",
           count(*) FILTER (WHERE o."userId" = ${userId}::uuid AND o."paymentMethod" = 'CARD')::int AS "waiting"
    FROM "customer_order" o
    WHERE (o."userId" = ${userId}::uuid OR o."shipPhone" = ${phone}) AND ${OPEN}`;
  return rows[0]!;
}

export async function countNewCustomerOrders(tx: Tx, now: Date) {
  const hourAgo = utc(new Date(now.getTime() - 3600_000));
  const rows = await tx.$queryRaw<{ lastHour: number; waiting: number }[]>`
    SELECT count(*) FILTER (WHERE o."paymentMethod" <> 'CARD' AND o."placedAt" > ${hourAgo})::int AS "lastHour",
           count(*) FILTER (WHERE o."paymentMethod" = 'CARD' AND o."paymentStatus" = 'AWAITING' AND o."status" = 'PENDING')::int AS "waiting"
    FROM "customer_order" o
    WHERE (o."placedAt" > ${hourAgo} OR o."paymentStatus" = 'AWAITING') AND NOT ${known(Prisma.sql`o."userId"`)}`;
  return rows[0]!;
}

export const setOrdersBlocked = (tx: Tx, userIds: string[], at: Date | null) =>
  tx.user.updateMany({
    where: { id: { in: userIds }, role: "CUSTOMER", ordersBlockedAt: at ? null : { not: null } },
    data: { ordersBlockedAt: at },
  });

/** Which of these accounts have paid or received an order. */
export async function knownCustomers(db: Pick<Tx, "$queryRaw">, userIds: string[]) {
  if (userIds.length === 0) return new Set<string>();
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT DISTINCT k."userId" AS "id" FROM "customer_order" k
    WHERE k."userId" = ANY(${userIds}::uuid[]) AND (k."status" = 'DELIVERED' OR k."paymentStatus" = 'PAID')`;
  return new Set(rows.map((r) => r.id));
}
