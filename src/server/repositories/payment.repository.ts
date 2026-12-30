import type { PaymentAttemptStatus, PaymentProviderName } from "@/domain/payment";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";
import { utc } from "@/server/repositories/inventory.repository";

type Db = Tx | ReturnType<typeof getDb>;

export type PaymentRow = {
  id: string;
  orderId: string;
  provider: PaymentProviderName;
  status: PaymentAttemptStatus;
  amount: number;
  currency: string;
  providerRef: string | null;
  transactionId: string | null;
  expiresAt: Date;
};

const select = {
  id: true,
  orderId: true,
  provider: true,
  status: true,
  amount: true,
  currency: true,
  providerRef: true,
  transactionId: true,
  expiresAt: true,
} as const;

export async function insertPayment(
  tx: Tx,
  p: { orderId: string; provider: PaymentProviderName; amount: number; expiresAt: Date },
  now: Date,
): Promise<{ id: string }> {
  return tx.payment.create({
    data: {
      orderId: p.orderId,
      provider: p.provider,
      amount: p.amount,
      currency: "EGP",
      expiresAt: p.expiresAt,
      createdAt: now,
      updatedAt: now,
    },
    select: { id: true },
  });
}

/** A transfer staff have seen arrive: paid at once. Its reference is unique, so it cannot pay for a second order. */
export const insertConfirmedTransfer = (
  tx: Tx,
  p: { orderId: string; amount: number; reference: string },
  now: Date,
) =>
  tx.payment.create({
    data: {
      orderId: p.orderId,
      provider: "manual",
      status: "SUCCEEDED",
      amount: p.amount,
      currency: "EGP",
      providerRef: p.reference,
      transactionId: p.reference,
      expiresAt: now,
      paidAt: now,
      createdAt: now,
      updatedAt: now,
    },
  });

export async function setProviderRef(
  db: Db,
  paymentId: string,
  providerRef: string,
  now: Date,
): Promise<void> {
  await db.payment.update({ where: { id: paymentId }, data: { providerRef, updatedAt: now } });
}

export async function findPaymentByRef(
  provider: string,
  providerRef: string,
  db: Db = getDb(),
): Promise<PaymentRow | null> {
  const row = await db.payment.findUnique({
    where: { provider_providerRef: { provider, providerRef } },
    select,
  });
  return row as PaymentRow | null;
}

export async function readPayment(db: Db, paymentId: string): Promise<PaymentRow | null> {
  const row = await db.payment.findUnique({ where: { id: paymentId }, select });
  return row as PaymentRow | null;
}

export type PaymentWithOrder = PaymentRow & {
  order: {
    number: number;
    status: string;
    paymentStatus: string;
    locale: string;
    userId: string | null;
  };
};

/** One attempt with its order's headline, only when the order belongs to `userId` (anyone else's is null). */
export async function readPaymentOfUser(
  userId: string,
  paymentId: string,
  db: Db = getDb(),
): Promise<PaymentWithOrder | null> {
  const row = await db.payment.findFirst({
    where: { id: paymentId, order: { userId } },
    select: {
      ...select,
      order: {
        select: { number: true, status: true, paymentStatus: true, locale: true, userId: true },
      },
    },
  });
  return row as PaymentWithOrder | null;
}

/** Marks an attempt that never opened (the gateway refused to create a session) so it is not left looking alive. */
export async function markAttempt(
  db: Db,
  paymentId: string,
  status: "FAILED" | "EXPIRED",
  now: Date,
): Promise<void> {
  await db.payment.updateMany({
    where: { id: paymentId, status: { in: ["CREATED", "FAILED"] } },
    data: { status, updatedAt: now },
  });
}

export async function markAttemptSucceeded(
  tx: Tx,
  paymentId: string,
  transactionId: string,
  now: Date,
): Promise<void> {
  await tx.payment.update({
    where: { id: paymentId },
    data: { status: "SUCCEEDED", transactionId, paidAt: now, updatedAt: now },
  });
}

/** Every attempt of the order that is still open stops being payable (paid elsewhere, or the order closed). */
export async function expireOpenAttempts(
  tx: Tx,
  orderId: string,
  exceptId: string | null,
  now: Date,
): Promise<void> {
  await tx.payment.updateMany({
    where: {
      orderId,
      status: { in: ["CREATED", "FAILED"] },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    data: { status: "EXPIRED", updatedAt: now },
  });
}

export async function eventExists(tx: Tx, provider: string, eventId: string): Promise<boolean> {
  return (await tx.paymentEvent.count({ where: { provider, eventId } })) > 0;
}

/**
 * Appends one event. `false` means the (provider, eventId) pair already exists (a repeated callback that raced past the
 * earlier check): the caller treats the callback as already handled.
 */
export async function insertEvent(
  tx: Tx,
  e: {
    paymentId: string | null;
    provider: string;
    eventId: string;
    kind: string;
    outcome: string;
    amount: number | null;
  },
  now: Date,
): Promise<boolean> {
  const id = crypto.randomUUID();
  const rows = await tx.$queryRaw<{ id: string }[]>`
    INSERT INTO "payment_event" ("id", "paymentId", "provider", "eventId", "kind", "outcome", "amount", "createdAt")
    VALUES (${id}::uuid, ${e.paymentId}::uuid, ${e.provider}, ${e.eventId}, ${e.kind}, ${e.outcome}, ${e.amount}, ${utc(now)})
    ON CONFLICT ("provider", "eventId") DO NOTHING
    RETURNING "id"`;
  return rows.length === 1;
}

export async function activeReservationCount(db: Db, orderId: string, now: Date): Promise<number> {
  return db.stockReservation.count({
    where: { orderId, status: "ACTIVE", expiresAt: { gt: now } },
  });
}

/** Per paid attempt of an order: the most the gateway ever reported as sent back, and its transaction. */
export async function gatewayRefundReports(orderId: string, db: Db = getDb()) {
  const payments = await db.payment.findMany({
    where: { orderId, status: "SUCCEEDED" },
    select: {
      provider: true,
      transactionId: true,
      events: { where: { kind: { in: ["REFUNDED", "VOIDED"] } }, select: { amount: true } },
    },
  });
  return payments.flatMap((p) => {
    const refundedTotal = Math.max(0, ...p.events.map((e) => e.amount ?? 0));
    return refundedTotal > 0 && p.transactionId
      ? [{ provider: p.provider, transactionId: p.transactionId, refundedTotal }]
      : [];
  });
}
