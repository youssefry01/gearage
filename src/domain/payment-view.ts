/**
 * What the card-payment screens need that involves no I/O (ADR 0037): how an order is described to the shopper,
 * what the payment-return page says for each state, whether "Pay now" is offered, and which gateway links the browser
 * may follow. Pure and framework-free so every rule is unit-tested without a browser.
 */
import {
  PAYMENT_MIN_SESSION_SECONDS,
  PAYMENT_WINDOW_SECONDS,
  orderAwaitsPayment,
  sessionSeconds,
  type OrderPaymentStatus,
} from "./payment";
import type { OrderStatus } from "./order";
import type { PaymentMethod } from "./payment-settings";

export type OrderPaymentFacts = {
  status: OrderStatus | string;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
};

/** The word the order's badge shows: the status, except an unpaid card order, which is "waiting for payment". */
export type DisplayStatus = OrderStatus | "AWAITING_PAYMENT";

export function displayStatus(o: OrderPaymentFacts): DisplayStatus {
  return orderAwaitsPayment(o) ? "AWAITING_PAYMENT" : (o.status as OrderStatus);
}

/**
 * What the payment-return page tells the shopper. It is computed from the ORDER as the server reads it now; the
 * gateway's redirect parameters are never an input.
 *  - `not_card`: a Cash on Delivery order (the page sends the shopper to the confirmation).
 *  - `paid`: the verified callback arrived (the page sends the shopper to the confirmation).
 *  - `waiting`: still unpaid and the stock hold lives: the callback may be a moment away, and "Pay now" is offered.
 *  - `waiting_transfer`: the money comes from outside the site; staff mark the order paid when it has arrived.
 *  - `window_closed`: unpaid and too late to open a new payment page, but the order is not closed yet.
 *  - `closed`: the order was cancelled or expired without a payment.
 *  - `refund_due`: the order is closed and the money it took is owed back.
 *  - `refunded`: that money has been sent back.
 */
export type ReturnState =
  | "not_card"
  | "paid"
  | "waiting"
  | "waiting_transfer"
  | "window_closed"
  | "closed"
  | "refund_due"
  | "refunded";

export function returnState(o: OrderPaymentFacts & { placedAt: Date }, now: Date): ReturnState {
  if (o.paymentMethod === "COD") return "not_card";
  if (o.paymentStatus === "PAID") return "paid";
  if (o.paymentStatus === "REFUND_DUE") return "refund_due";
  if (o.paymentStatus === "REFUNDED") return "refunded";
  if (orderAwaitsPayment(o) && o.paymentMethod === "TRANSFER") return "waiting_transfer";
  if (orderAwaitsPayment(o))
    return sessionSeconds(o.placedAt, now) >= PAYMENT_MIN_SESSION_SECONDS
      ? "waiting"
      : "window_closed";
  return "closed";
}

/** "Pay now" is offered while a new payment page can still be opened inside the hold. The server re-checks. */
export const canPayNow = (o: OrderPaymentFacts & { placedAt: Date }, now: Date): boolean =>
  returnState(o, now) === "waiting";

/** Minutes the stock is held while paying, for the checkout note. */
export const PAYMENT_WINDOW_MINUTES = PAYMENT_WINDOW_SECONDS / 60;

/**
 * Whether the browser may navigate to the address the server returned for a gateway page: HTTPS (the real gateway) or
 * this very site (the stand-in page). Anything else (a `javascript:` or `data:` link, another plain-HTTP host) is
 * refused. The address comes from our own server, so this is a second lock, not the first.
 */
export function isSafeGatewayUrl(raw: string, currentOrigin: string): boolean {
  let url: URL;
  try {
    url = new URL(raw, currentOrigin);
  } catch {
    return false;
  }
  if (url.protocol === "https:") return true;
  return url.origin === new URL(currentOrigin).origin && url.protocol === "http:";
}

/** Message keys under `Payment.errors` for a payment that could not be opened. */
export type PayErrorKey =
  "closed" | "notPayable" | "rateLimited" | "unavailable" | "signedOut" | "generic";

export function payOutcome(error: { code?: string; issue?: string } | undefined): PayErrorKey {
  if (error?.issue === "payment_window_closed") return "closed";
  if (error?.issue === "not_payable") return "notPayable";
  if (error?.code === "UNAUTHENTICATED") return "signedOut";
  if (error?.code === "RATE_LIMITED") return "rateLimited";
  if (error?.code === "UNAVAILABLE") return "unavailable";
  return "generic";
}
