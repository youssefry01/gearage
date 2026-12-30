/**
 * What the order pages need that involves no I/O (ADR 0035): the status timeline, the page number of the order
 * list, and what the cancel button tells the shopper for each way a cancel can end. Pure and framework-free, so the
 * rules are unit-tested without a browser.
 */
import type { OrderStatus } from "./order";

// --- Status timeline ----------------------------------------------------------------------------------------------

/** The normal life of an order, in order. CANCELLED and RETURNED are exits, not steps on this path. */
export const FULFILMENT_PATH = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] as const;
export type PathStatus = (typeof FULFILMENT_PATH)[number];
/** Gift cards have no parcel: paid is delivered (ADR 0059). */
const DIGITAL_PATH: readonly PathStatus[] = ["PENDING", "DELIVERED"];

export type TimelineState = "done" | "current" | "upcoming" | "stopped";
export type TimelineStep = {
  status: OrderStatus;
  state: TimelineState;
  /** When the order reached this status; null for a step not reached yet (or one the history does not record). */
  at: Date | null;
};

export type TimelineEvent = { toStatus: OrderStatus; createdAt: Date };

/**
 * The steps to draw for an order.
 *  - An order on its way shows the whole path: reached steps are "done" with their time, the present step is "current",
 *    the rest are "upcoming" so the shopper sees what is still to come.
 *  - A DELIVERED order has every step done (nothing is "current": it arrived).
 *  - A CANCELLED or RETURNED order shows only the path steps it actually reached, then the exit as "stopped": there is
 *    no point promising a "Shipped" step to an order that was cancelled before it was packed.
 * Times come from the status history (the latest event for a status wins); the first step falls back to `placedAt`
 * for an order whose history has no row for it.
 */
export function buildTimeline(
  status: OrderStatus,
  events: readonly TimelineEvent[],
  placedAt: Date,
  digital = false,
): TimelineStep[] {
  const path: readonly PathStatus[] = digital ? DIGITAL_PATH : FULFILMENT_PATH;
  const at = new Map<OrderStatus, Date>();
  for (const e of events) at.set(e.toStatus, e.createdAt);
  if (!at.has("PENDING")) at.set("PENDING", placedAt);

  if (status === "CANCELLED" || status === "RETURNED") {
    const reached: TimelineStep[] = path
      .filter((s) => at.has(s))
      .map((s) => ({
        status: s,
        state: "done",
        at: at.get(s) ?? null,
      }));
    return [...reached, { status, state: "stopped", at: at.get(status) ?? null }];
  }

  const index = path.indexOf(status as PathStatus);
  return path.map((s, i): TimelineStep => {
    if (status === "DELIVERED" || i < index)
      return { status: s, state: "done", at: at.get(s) ?? null };
    if (i === index) return { status: s, state: "current", at: at.get(s) ?? null };
    return { status: s, state: "upcoming", at: null };
  });
}

// --- The order list -----------------------------------------------------------------------------------------------

export const ORDERS_PAGE_SIZE = 10;

/** `?page=` as typed: a positive whole number of at most six digits, anything else is page 1 (never an error). */
export function parsePageParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^[1-9]\d{0,5}$/.test(value)) return 1;
  return Number(value);
}

export const pageCount = (total: number, size = ORDERS_PAGE_SIZE): number =>
  Math.max(1, Math.ceil(total / size));

// --- Cancel -------------------------------------------------------------------------------------------------------

/** Message keys under `Account.orderDetail.cancel`. */
export type CancelMessageKey =
  | "cancelled"
  | "alreadyCancelled"
  | "notCancellable"
  | "rateLimited"
  | "unavailable"
  | "signedOut"
  | "generic";

export type CancelOutcome = {
  messageKey: CancelMessageKey;
  /** The order is (or just became) cancelled, or was already: shown as a calm confirmation, not an error. */
  ok: boolean;
  /** Re-read the page: the order's real state differs from what the shopper was looking at. */
  refresh: boolean;
};

/**
 * What the cancel button says. A race (staff confirmed the order a moment before, or it was cancelled in another tab)
 * is not an error screen: the shopper gets one calm sentence and the page shows the real state.
 */
export function cancelOutcome(input: {
  data?: { status: "cancelled" | "already_cancelled" };
  error?: { code?: string; issue?: string };
}): CancelOutcome {
  if (input.data?.status === "cancelled")
    return { messageKey: "cancelled", ok: true, refresh: true };
  if (input.data?.status === "already_cancelled")
    return { messageKey: "alreadyCancelled", ok: true, refresh: true };
  const { code, issue } = input.error ?? {};
  if (issue === "not_cancellable")
    return { messageKey: "notCancellable", ok: false, refresh: true };
  if (code === "UNAUTHENTICATED") return { messageKey: "signedOut", ok: false, refresh: false };
  if (code === "RATE_LIMITED") return { messageKey: "rateLimited", ok: false, refresh: false };
  if (code === "UNAVAILABLE") return { messageKey: "unavailable", ok: false, refresh: false };
  return { messageKey: "generic", ok: false, refresh: false };
}
