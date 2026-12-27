/**
 * Returns (M8b-2, ADR 0044). Pure: no I/O, no framework. Money is integer piastres.
 *
 * A return is made of units of order PARTS (`order_item_component`), so a defective GPU inside a bundle can come back on
 * its own. The windows and rules below are the owner-approved defaults and still need a lawyer's review.
 */

export const RETURN_REASONS = ["CHANGE_OF_MIND", "DEFECTIVE", "DAMAGED", "WRONG_ITEM"] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];

export const RETURN_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
  "RECEIVED",
] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

/** Still waiting for the store or the shopper: blocks account deletion, and can be cancelled by the shopper. */
export const isOpenReturn = (status: ReturnStatus): boolean =>
  status === "REQUESTED" || status === "APPROVED";

/** Holds its units: they cannot be asked for again. */
export const countsAgainstQuantity = (status: ReturnStatus): boolean =>
  isOpenReturn(status) || status === "RECEIVED";

export const RETURN_WINDOW_DAYS = { CHANGE_OF_MIND: 14, DEFECT: 30 } as const;
export const RETURN_NOTE_MAX = 500;

export const windowDays = (reason: ReturnReason): number =>
  reason === "CHANGE_OF_MIND" ? RETURN_WINDOW_DAYS.CHANGE_OF_MIND : RETURN_WINDOW_DAYS.DEFECT;

export const returnDeadline = (deliveredAt: Date, reason: ReturnReason): Date =>
  new Date(deliveredAt.getTime() + windowDays(reason) * 24 * 60 * 60 * 1000);

export const withinWindow = (deliveredAt: Date, reason: ReturnReason, now: Date): boolean =>
  now.getTime() <= returnDeadline(deliveredAt, reason).getTime();

/** The reasons still open for a delivery date (none once the longest window has passed). */
export const openReasons = (deliveredAt: Date, now: Date): ReturnReason[] =>
  RETURN_REASONS.filter((r) => withinWindow(deliveredAt, r, now));

/** Units go back on the shelf by default only when nothing is said to be wrong with them. */
export const restocksByDefault = (reason: ReturnReason): boolean =>
  reason === "CHANGE_OF_MIND" || reason === "WRONG_ITEM";

export type ReturnablePart = {
  componentId: string;
  /** Units of this part in the whole order line. */
  quantity: number;
  /** What was actually paid for all of those units (after the promo). */
  paidTotal: number;
  /** Units already held by an open or received return, and the money already promised for them. */
  takenQuantity: number;
  takenAmount: number;
};

export type ReturnableLine = {
  itemId: string;
  isBundle: boolean;
  /** Units of the line (bundles bought, or units of a product). */
  quantity: number;
  parts: readonly ReturnablePart[];
};

export const remainingUnits = (part: ReturnablePart): number =>
  Math.max(0, part.quantity - part.takenQuantity);

/** How many WHOLE bundles can still be returned (every part complete). */
export const remainingBundles = (line: ReturnableLine): number =>
  line.parts.length === 0
    ? 0
    : Math.min(
        ...line.parts.map((p) => Math.floor(remainingUnits(p) / (p.quantity / line.quantity))),
      );

export type Selection = { componentId: string; quantity: number };

export type ReturnPlan =
  | {
      ok: true;
      items: { componentId: string; quantity: number; amount: number }[];
      itemsRefund: number;
      shippingRefund: number;
    }
  | { ok: false; issue: "nothing_selected" | "quantity_unavailable" | "whole_bundle_required" };

/**
 * The refund for `quantity` more units of a part. Cumulative and rounded down, so however the units come back the amounts
 * add up to exactly what was paid for the part, never a piastre more.
 */
export function partRefund(part: ReturnablePart, quantity: number): number {
  const upTo = Math.floor((part.paidTotal * (part.takenQuantity + quantity)) / part.quantity);
  return Math.max(0, Math.min(part.paidTotal, upTo) - part.takenAmount);
}

/**
 * Turns a selection into the items and money of a return.
 *  - No part can be asked for twice, or beyond what is left.
 *  - Change of mind returns whole bundles: every part of the bundle, in the same number of bundles.
 *  - The delivery fee is given back only when this ONE request returns every unit of the order.
 */
export function planReturn(input: {
  reason: ReturnReason;
  lines: readonly ReturnableLine[];
  selection: readonly Selection[];
  shippingFee: number;
}): ReturnPlan {
  const wanted = new Map<string, number>();
  for (const s of input.selection) {
    if (!Number.isInteger(s.quantity) || s.quantity < 0)
      return { ok: false, issue: "quantity_unavailable" };
    if (s.quantity > 0) wanted.set(s.componentId, (wanted.get(s.componentId) ?? 0) + s.quantity);
  }
  if (wanted.size === 0) return { ok: false, issue: "nothing_selected" };

  const items: { componentId: string; quantity: number; amount: number }[] = [];
  let found = 0;
  let everything = true;
  for (const line of input.lines) {
    const bundleCounts = new Set<number>();
    for (const part of line.parts) {
      const quantity = wanted.get(part.componentId) ?? 0;
      if (quantity !== part.quantity) everything = false;
      if (line.isBundle) bundleCounts.add(quantity / (part.quantity / line.quantity));
      if (quantity === 0) continue;
      found += 1;
      if (quantity > remainingUnits(part)) return { ok: false, issue: "quantity_unavailable" };
      items.push({ componentId: part.componentId, quantity, amount: partRefund(part, quantity) });
    }
    if (line.isBundle && input.reason === "CHANGE_OF_MIND") {
      const [count] = bundleCounts;
      if (bundleCounts.size > 1 || !Number.isInteger(count))
        return { ok: false, issue: "whole_bundle_required" };
    }
  }
  // An id that is not part of this order.
  if (found !== wanted.size) return { ok: false, issue: "quantity_unavailable" };
  return {
    ok: true,
    items,
    itemsRefund: items.reduce((n, i) => n + i.amount, 0),
    shippingRefund: everything ? input.shippingFee : 0,
  };
}
