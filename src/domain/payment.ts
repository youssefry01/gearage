/**
 * Online payments (ADR 0036). Pure: no I/O, no framework, no gateway names beyond the provider ids.
 *
 * Three small things live here:
 *  1. The vocabulary every gateway adapter translates its callbacks into (`GatewayEvent`), so nothing outside an adapter
 *     knows Paymob's field names.
 *  2. The attempt STATE MACHINE (CREATED -> FAILED -> SUCCEEDED is allowed because a declined card can be retried inside
 *     the same gateway session; SUCCEEDED is final).
 *  3. `decideCallback`: given a VERIFIED event, the attempt, the order and whether the order's stock reservation is
 *     still alive, the ONE decision of what to do. The service executes it; keeping the decision pure is what lets the
 *     tests cover every combination (late payment, double payment, paid after cancel, wrong amount) without a database.
 */

import type { PaymentMethod } from "./payment-settings";

export const PAYMENT_PROVIDERS = ["paymob", "mock"] as const;
export type PaymentProviderName = (typeof PAYMENT_PROVIDERS)[number];

/** How long a card order holds its stock and its gateway session stays payable (ADR 0008: about 30 minutes). */
export const PAYMENT_WINDOW_SECONDS = 30 * 60;
/**
 * A payment that lands just after the window (3-D Secure in flight at the deadline) is still honoured while the order
 * has not been swept: the sweeper only closes unpaid card orders this long AFTER the window ended.
 */
export const PAYMENT_GRACE_SECONDS = 10 * 60;

export type PaymentAttemptStatus = "CREATED" | "SUCCEEDED" | "FAILED" | "EXPIRED";
export type OrderPaymentStatus =
  "UNPAID" | "PAID" | "AWAITING" | "ABANDONED" | "REFUND_DUE" | "REFUNDED";

const ATTEMPT_NEXT: Readonly<Record<PaymentAttemptStatus, readonly PaymentAttemptStatus[]>> = {
  CREATED: ["SUCCEEDED", "FAILED", "EXPIRED"],
  // A declined card can be retried in the same session, so a failed attempt may still succeed (or expire).
  FAILED: ["SUCCEEDED", "EXPIRED"],
  EXPIRED: ["SUCCEEDED"], // a late success: the decision below says what happens to the ORDER
  SUCCEEDED: [],
};

export const canAttemptTransition = (
  from: PaymentAttemptStatus,
  to: PaymentAttemptStatus,
): boolean => ATTEMPT_NEXT[from].includes(to);

/** What a gateway told us, in our words. Built only by an adapter AFTER its signature check. */
export type GatewayEventKind = "SUCCEEDED" | "FAILED" | "PENDING" | "REFUNDED" | "VOIDED";

export type GatewayEvent = {
  provider: PaymentProviderName;
  /** Unique per provider and state: the gateway's transaction id plus the kind. A retried callback has the same one. */
  eventId: string;
  kind: GatewayEventKind;
  /** The gateway's own id for the attempt (what we stored as `providerRef`). */
  providerRef: string;
  /** Our reference sent when the session was created (the attempt id), when the gateway echoes it. */
  merchantReference: string | null;
  transactionId: string;
  /** Piastres (the gateway's "cents"). */
  amount: number;
  currency: string;
  /** For REFUNDED and VOIDED: all that has gone back for this payment so far. Null when the gateway did not say. */
  refundedTotal?: number | null;
};

export type DecisionInput = {
  event: GatewayEvent;
  payment: { status: PaymentAttemptStatus; amount: number; currency: string };
  order: { status: string; paymentStatus: OrderPaymentStatus; paymentMethod: PaymentMethod };
  /** An ACTIVE, unexpired stock reservation still exists for the order. */
  reservationAlive: boolean;
};

export type Decision =
  /** Money went back for a payment we received: the refund rules decide whether it can be recorded (gateway-refund.ts). */
  | { action: "refund" }
  /** Record the event, change nothing else. */
  | { action: "record"; outcome: string }
  /** The attempt failed (the order keeps waiting: the shopper may retry in the same session). */
  | { action: "mark_failed"; outcome: "failed_recorded" }
  /** Money for a wrong amount or currency: never mark paid; keep the evidence and alert. */
  | { action: "reject"; outcome: "amount_mismatch" | "unexpected_order" }
  /** Success for the order that was waiting. `stock` says how the units are secured. */
  | {
      action: "pay_order";
      stock: "convert_reservation" | "reacquire";
      outcome: "applied" | "applied_late";
    }
  /** Success, but the order was already paid by another attempt: the attempt succeeds, the order is untouched, a human refunds. */
  | { action: "mark_attempt_paid_only"; outcome: "double_payment" }
  /** Success for an order that was closed (expired, cancelled): the order stays closed, the money is owed back. */
  | { action: "refund_due"; outcome: "paid_after_close" };

/**
 * The decision table. Order of checks matters: a wrong amount is refused before anything else; a repeated success is
 * recognised before the order is looked at.
 */
export function decideCallback({
  event,
  payment,
  order,
  reservationAlive,
}: DecisionInput): Decision {
  switch (event.kind) {
    case "PENDING":
      return { action: "record", outcome: "pending_recorded" };
    case "REFUNDED":
    case "VOIDED":
      if (payment.status !== "SUCCEEDED") return { action: "record", outcome: "refund_recorded" };
      return event.currency === payment.currency
        ? { action: "refund" }
        : { action: "record", outcome: "refund_needs_staff" };
    case "FAILED":
      return payment.status === "CREATED"
        ? { action: "mark_failed", outcome: "failed_recorded" }
        : { action: "record", outcome: "failed_ignored" };
    case "SUCCEEDED": {
      if (event.amount !== payment.amount || event.currency !== payment.currency)
        return { action: "reject", outcome: "amount_mismatch" };
      if (payment.status === "SUCCEEDED") return { action: "record", outcome: "duplicate_success" };
      if (order.paymentMethod !== "CARD") return { action: "reject", outcome: "unexpected_order" };
      if (order.paymentStatus === "PAID")
        return { action: "mark_attempt_paid_only", outcome: "double_payment" };
      if (order.paymentStatus === "AWAITING" && order.status === "PENDING")
        return reservationAlive
          ? { action: "pay_order", stock: "convert_reservation", outcome: "applied" }
          : { action: "pay_order", stock: "reacquire", outcome: "applied_late" };
      return { action: "refund_due", outcome: "paid_after_close" };
    }
  }
}

/** True when the order may still be paid: waiting for a card payment or a transfer, not cancelled. */
export const orderAwaitsPayment = (o: {
  status: string;
  paymentStatus: OrderPaymentStatus;
  paymentMethod: PaymentMethod;
}): boolean =>
  o.paymentMethod !== "COD" && o.paymentStatus === "AWAITING" && o.status === "PENDING";

/** The instant after which the sweeper closes an unpaid card order. */
export const sweepCutoff = (now: Date): Date =>
  new Date(now.getTime() - (PAYMENT_WINDOW_SECONDS + PAYMENT_GRACE_SECONDS) * 1000);

/** Fewer seconds than this left in the window is too late to open a gateway page. */
export const PAYMENT_MIN_SESSION_SECONDS = 120;

/** Seconds a NEW gateway session may stay open for an order placed at `placedAt`, never past the stock hold. */
export function sessionSeconds(placedAt: Date, now: Date): number {
  const end = placedAt.getTime() + PAYMENT_WINDOW_SECONDS * 1000;
  return Math.max(0, Math.floor((end - now.getTime()) / 1000));
}

/** Every successful online payment on an order beyond the first is a double charge that someone must refund. */
export const isDoubleCharge = (succeededAttempts: number): boolean => succeededAttempts > 1;
