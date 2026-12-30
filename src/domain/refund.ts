/**
 * What the store still owes on one order (ADR 0044). Pure. Money is integer piastres.
 *
 * One function answers it, so the account-deletion blocker, the staff refund command and the order page cannot disagree.
 */
import type { PaymentMethod } from "./payment-settings";

export type RefundFacts = {
  status: string;
  paymentStatus: string;
  paymentMethod: PaymentMethod;
  total: number;
  /** Successful payments on the order, by card or by transfer (more than one is a double charge). */
  succeededPayments: number;
  /** The parcel was handed over, so a Cash on Delivery order's cash was collected. */
  wasDelivered: boolean;
  /** The money promised by returns whose goods have ARRIVED (goods first, money after). */
  receivedReturns: readonly number[];
  /** The money promised for gift card codes that did not work (ADR 0059). */
  codeRefunds?: readonly number[];
  /** Refunds already recorded. */
  refunds: readonly number[];
};

export type RefundBalance = { collected: number; due: number; refunded: number; owed: number };

const add = (values: readonly number[]): number => values.reduce((n, v) => n + v, 0);

export function refundBalance(f: RefundFacts): RefundBalance {
  let collected =
    f.paymentMethod !== "COD" ? f.succeededPayments * f.total : f.wasDelivered ? f.total : 0;
  // Both statuses are only ever set when money arrived; never let a missing attempt row hide it.
  if (f.paymentStatus === "REFUND_DUE" || (f.paymentMethod !== "COD" && f.paymentStatus === "PAID"))
    collected = Math.max(collected, f.total);

  const everything =
    f.paymentStatus === "REFUND_DUE" ||
    f.status === "CANCELLED" ||
    // The parcel came back without a return request (refused at the door).
    (f.status === "RETURNED" && f.receivedReturns.length === 0);
  const doubleCharge = f.paymentMethod !== "COD" ? Math.max(0, f.succeededPayments - 1) : 0;
  const due = Math.min(
    collected,
    everything
      ? collected
      : doubleCharge * f.total + add(f.receivedReturns) + add(f.codeRefunds ?? []),
  );
  const refunded = add(f.refunds);
  return { collected, due, refunded, owed: Math.max(0, due - refunded) };
}

/** A closed order whose money has all gone back is shown as refunded. */
export const isFullyRefunded = (f: RefundFacts): boolean => {
  const b = refundBalance(f);
  return (
    b.collected > 0 &&
    b.refunded >= b.collected &&
    (f.status === "CANCELLED" || f.status === "RETURNED")
  );
};

/** A long run of digits is an account, card or phone number, which must never be stored as a reference. */
export const looksLikeAccountNumber = (reference: string): boolean =>
  /\d{11,}/.test(reference.replace(/[\s-]/g, ""));

/** Days the store gives itself to send money back (shown to the shopper). Needs legal review. */
export const REFUND_DAYS = 7;
