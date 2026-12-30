import { Prisma } from "@/generated/prisma/client";
import type { ReturnReason, ReturnStatus } from "@/domain/returns";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";

type Db = Tx | ReturnType<typeof getDb>;

/**
 * Everything the return and refund rules need about ONE order. Callers that act on it hold the order's row lock, so the
 * quantities and money read here cannot change under them. One relation per query: a transaction has one connection.
 */
export async function loadLedger(orderId: string, db: Db = getDb()) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      number: true,
      userId: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      digital: true,
      total: true,
      shippingFee: true,
      locale: true,
      customerEmail: true,
    },
  });
  if (!order) return null;
  const items = await db.orderItem.findMany({
    where: { orderId },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      type: true,
      titleEn: true,
      titleAr: true,
      quantity: true,
      components: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          productId: true,
          titleEn: true,
          titleAr: true,
          quantity: true,
          allocatedTotal: true,
        },
      },
    },
  });
  const delivered = await db.orderStatusEvent.findFirst({
    where: { orderId, toStatus: "DELIVERED" },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  const returns = await db.returnRequest.findMany({
    where: { orderId },
    orderBy: { number: "asc" },
    include: { items: { select: { componentId: true, quantity: true, amount: true } } },
  });
  const refunds = await db.refund.findMany({
    where: { orderId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      returnId: true,
      amount: true,
      method: true,
      reference: true,
      createdAt: true,
    },
  });
  const succeededPayments = await db.payment.count({ where: { orderId, status: "SUCCEEDED" } });
  const problems = await db.codeProblem.findMany({
    where: { orderId, status: "REFUNDED" },
    select: { refundAmount: true },
  });
  return {
    order,
    items,
    deliveredAt: delivered?.createdAt ?? null,
    returns,
    refunds,
    succeededPayments,
    codeRefunds: problems.map((p) => p.refundAmount ?? 0),
  };
}

export type Ledger = NonNullable<Awaited<ReturnType<typeof loadLedger>>>;

export async function insertReturn(
  tx: Tx,
  input: {
    orderId: string;
    userId: string;
    reason: ReturnReason;
    note: string | null;
    itemsRefund: number;
    shippingRefund: number;
    idempotencyKey: string;
    items: readonly { componentId: string; quantity: number; amount: number }[];
  },
  now: Date,
) {
  const { items, ...data } = input;
  const request = await tx.returnRequest.create({
    data: { ...data, createdAt: now, updatedAt: now },
    select: { id: true, number: true },
  });
  await tx.returnItem.createMany({
    data: items.map((i) => ({ ...i, returnId: request.id })),
  });
  return request;
}

export async function updateReturn(
  tx: Tx,
  id: string,
  data: {
    status: ReturnStatus;
    staffNote?: string | null;
    restocked?: boolean;
    decidedAt?: Date;
    receivedAt?: Date;
  },
  now: Date,
): Promise<void> {
  await tx.returnRequest.update({ where: { id }, data: { ...data, updatedAt: now } });
}

export async function findReturnByNumber(number: number, db: Db = getDb()) {
  return db.returnRequest.findUnique({
    where: { number },
    select: { id: true, orderId: true },
  });
}

export async function findReturnOfUser(userId: string, id: string, db: Db = getDb()) {
  return db.returnRequest.findFirst({
    where: { id, order: { userId } },
    select: { id: true, orderId: true },
  });
}

export async function findOrderIdByNumber(number: number, db: Db = getDb()) {
  const row = await db.order.findUnique({ where: { number }, select: { id: true } });
  return row?.id ?? null;
}

export async function listReturns(statuses: readonly ReturnStatus[], db: Db = getDb()) {
  return db.returnRequest.findMany({
    where: { status: { in: [...statuses] } },
    orderBy: { number: "asc" },
    take: 200,
    select: {
      number: true,
      status: true,
      reason: true,
      itemsRefund: true,
      shippingRefund: true,
      createdAt: true,
      order: { select: { number: true, paymentMethod: true } },
    },
  });
}

/** Orders that may still be owed money: the staff's work list. The rules then decide the amount. */
export async function listRefundCandidateIds(db: Db = getDb()): Promise<string[]> {
  const rows = await db.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT o."id" FROM "customer_order" o
    WHERE o."paymentStatus"::text = 'REFUND_DUE'
       OR (o."status" IN ('CANCELLED', 'RETURNED') AND o."paymentStatus"::text = 'PAID')
       OR EXISTS (SELECT 1 FROM "return_request" r WHERE r."orderId" = o."id" AND r."status" = 'RECEIVED')
       OR EXISTS (SELECT 1 FROM "code_problem" c WHERE c."orderId" = o."id" AND c."status" = 'REFUNDED')
       OR (SELECT COUNT(*) FROM "payment" p WHERE p."orderId" = o."id" AND p."status" = 'SUCCEEDED') > 1
    ORDER BY o."number" LIMIT 500`);
  return rows.map((r) => r.id);
}

export async function insertRefund(
  tx: Tx,
  data: {
    orderId: string;
    returnId: string | null;
    amount: number;
    method: "CARD_REVERSAL" | "BANK_TRANSFER" | "MOBILE_WALLET" | "CASH";
    reference: string;
    createdAt: Date;
  },
): Promise<void> {
  await tx.refund.create({ data });
}
