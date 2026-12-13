import { getDb } from "@/server/db/client";

type Db = Pick<ReturnType<typeof getDb>, "emailOutbox" | "payment" | "paymentEvent">;

export type EmailCounts = { sent: number; failed: number; oldestOverdueAt: Date | null };
export type PaymentCounts = { attempts: number; sessionFailures: number; anomalies: number };

/** Verified callbacks that did not add up. A signed message with the wrong amount, or for an order we never asked about. */
export const ANOMALY_OUTCOMES = ["amount_mismatch", "unexpected_order"] as const;

/**
 * Three small indexed counts over the last window, for the derived email state (M7b). Counts only: no row, address or
 * error text is read. `overdueBefore` is "now minus the grace": a PENDING message whose next attempt passed before it, or
 * a SENDING one whose lease ran out (a worker that died), has been waiting for somebody to pick it up.
 */
export async function readEmailCounts(
  since: Date,
  overdueBefore: Date,
  db: Db = getDb(),
): Promise<EmailCounts> {
  const [sent, failed, overdue] = await Promise.all([
    db.emailOutbox.count({ where: { status: "SENT", createdAt: { gte: since } } }),
    db.emailOutbox.count({
      where: { status: { in: ["FAILED", "EXPIRED"] }, createdAt: { gte: since } },
    }),
    db.emailOutbox.findFirst({
      where: {
        OR: [
          { status: "PENDING", nextAttemptAt: { lte: overdueBefore } },
          { status: "SENDING", lockedUntil: { lte: overdueBefore } },
        ],
      },
      orderBy: { nextAttemptAt: "asc" },
      select: { nextAttemptAt: true, lockedUntil: true, status: true },
    }),
  ]);
  const oldestOverdueAt = overdue
    ? overdue.status === "SENDING"
      ? (overdue.lockedUntil ?? overdue.nextAttemptAt)
      : overdue.nextAttemptAt
    : null;
  return { sent, failed, oldestOverdueAt };
}

/**
 * Counts over the last window for the derived payments state. A "session failure" is an attempt with no gateway id that
 * either ended as EXPIRED (the gateway call threw, see `startCardPayment`) or is still CREATED past the start grace (the
 * process died between the two steps). Attempts that opened and then timed out keep their gateway id and never count.
 */
export async function readPaymentCounts(
  since: Date,
  startedBefore: Date,
  db: Db = getDb(),
): Promise<PaymentCounts> {
  const [attempts, sessionFailures, anomalies] = await Promise.all([
    db.payment.count({ where: { createdAt: { gte: since } } }),
    db.payment.count({
      where: {
        createdAt: { gte: since },
        providerRef: null,
        OR: [{ status: "EXPIRED" }, { status: "CREATED", createdAt: { lte: startedBefore } }],
      },
    }),
    db.paymentEvent.count({
      where: { createdAt: { gte: since }, outcome: { in: [...ANOMALY_OUTCOMES] } },
    }),
  ]);
  return { attempts, sessionFailures, anomalies };
}
