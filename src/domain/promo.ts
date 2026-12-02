/**
 * Promo codes (M6a-3, ADR 0032). Pure: no I/O, no framework. Money is integer piastres, only through `domain/money`.
 *
 * Rules (owner-approved, HANDOFF section 16 item 25):
 *  - ONE code per order. A code is a percentage (basis points, with an optional cap) or a fixed amount.
 *  - A PERCENT code never discounts a bundle (the bundle price already is a discount); a FIXED code is an order-level
 *    amount and may include bundles. Gift cards and digital goods are never discounted by any code.
 *  - A code may be restricted to categories (the category and all its descendants qualify).
 *  - The minimum order is compared with the ELIGIBLE subtotal (the goods the code applies to), after item discounts
 *    (the price a line is sold at already includes any compare-at reduction) and before delivery.
 *  - Dates are UTC instants: the code works from `startsAt` (inclusive) until `expiresAt` (exclusive).
 *  - Limits are COUNTED AT ORDER CREATION (M6b), not at apply. Here they are only READ: an exhausted code is refused
 *    early so the shopper is not surprised at checkout. A per-person limit only applies when the person is known
 *    (`usage.byUser` is null for a guest, and the check is skipped; checkout requires an account, so it always runs there).
 *  - The discount never exceeds the eligible subtotal and is split across the eligible lines by `allocate` (largest
 *    remainder), so the shares add up exactly: orders snapshot a promo share per line, and a bundle line's share is then
 *    allocated to its components (`allocateToComponents`) for refunds and invoices.
 *  - The rejection REASON exists for logs and tests only. Shoppers see ONE generic failure message for every reason, so
 *    a code's existence, dates, limits and conditions cannot be probed (no enumeration, ADR 0032 item 5).
 */
import { allocate, mulQty, percentOfBps, sum, type Piastres } from "./money";

export type PromoKind = "PERCENT" | "FIXED";
export type PromoProductType = "PHYSICAL" | "BUNDLE" | "GIFT_CARD" | "DIGITAL";

export type PromoDefinition = {
  code: string;
  kind: PromoKind;
  /** PERCENT: basis points 1..10000. FIXED: piastres >= 1. */
  value: number;
  minOrder: Piastres | null;
  /** PERCENT only. */
  maxDiscount: Piastres | null;
  startsAt: Date;
  expiresAt: Date | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  isActive: boolean;
  /** Category paths the code is restricted to (`components/gpus`); empty = every category. */
  categoryPaths: readonly string[];
};

/** Redemptions that count toward the limits right now (released ones are not counted). */
export type PromoUsage = {
  total: number;
  /** This person's own count; null when the person is not known (a guest). */
  byUser: number | null;
};

/** The part of a priced cart line a code needs. Only lines that will actually be bought (quantity >= 1). */
export type PromoLine = {
  productId: string;
  type: PromoProductType;
  /** The product's category path, e.g. `components/gpus/nvidia`. */
  categoryPath: string;
  unitPrice: Piastres;
  quantity: number;
};

export type PromoRejection =
  | "inactive"
  | "not_started"
  | "expired"
  | "usage_limit"
  | "user_limit"
  | "below_minimum"
  | "nothing_eligible";

export type PromoLineShare = { productId: string; amount: Piastres };

export type PromoEvaluation =
  | {
      ok: true;
      code: string;
      kind: PromoKind;
      /** Total discount in piastres, at least 1 and at most the eligible subtotal. */
      discount: Piastres;
      eligibleSubtotal: Piastres;
      /** One entry per ELIGIBLE line, in cart order; the amounts add up to `discount` exactly. */
      shares: PromoLineShare[];
    }
  | { ok: false; reason: PromoRejection };

// --- The code as typed ----------------------------------------------------------------------------------------------

const CODE_SHAPE = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;

/**
 * Turns what a person typed into the stored form: Unicode-normalized (NFKC folds full-width letters and digits),
 * Arabic-Indic and Eastern Arabic-Indic digits mapped to 0-9 (NFKC does not do that; an Egyptian keyboard types them),
 * whitespace removed, upper-cased. Returns null when the result is not a possible code (the same shape the database
 * CHECK enforces), so garbage never reaches a query.
 */
export function normalizePromoCode(input: string): string | null {
  if (input.length > 64) return null;
  const code = input
    .normalize("NFKC")
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/gu, (d) => String(((d.codePointAt(0) ?? 0) % 16) % 10))
    .replace(/\s+/gu, "")
    .toUpperCase();
  return CODE_SHAPE.test(code) ? code : null;
}

// --- Evaluation -----------------------------------------------------------------------------------------------------

const inCategory = (categoryPath: string, restrictedTo: string): boolean =>
  categoryPath === restrictedTo || categoryPath.startsWith(`${restrictedTo}/`);

/** Whether a code of this kind may discount this line (type rules first, then the category restriction). */
export function isLineEligible(promo: PromoDefinition, line: PromoLine): boolean {
  if (line.quantity < 1) return false;
  if (line.type === "GIFT_CARD" || line.type === "DIGITAL") return false;
  if (promo.kind === "PERCENT" && line.type === "BUNDLE") return false;
  if (promo.categoryPaths.length === 0) return true;
  return promo.categoryPaths.some((p) => inCategory(line.categoryPath, p));
}

/**
 * Decides whether `promo` applies to these lines at `now` and, if so, how much it takes off and how that is split.
 * The order of the checks is fixed (it only matters for logs: every rejection looks the same to the shopper).
 */
export function evaluatePromo(
  promo: PromoDefinition,
  lines: readonly PromoLine[],
  usage: PromoUsage,
  now: Date,
): PromoEvaluation {
  if (!promo.isActive) return { ok: false, reason: "inactive" };
  if (now.getTime() < promo.startsAt.getTime()) return { ok: false, reason: "not_started" };
  if (promo.expiresAt !== null && now.getTime() >= promo.expiresAt.getTime())
    return { ok: false, reason: "expired" };
  if (promo.usageLimit !== null && usage.total >= promo.usageLimit)
    return { ok: false, reason: "usage_limit" };
  if (promo.perUserLimit !== null && usage.byUser !== null && usage.byUser >= promo.perUserLimit)
    return { ok: false, reason: "user_limit" };

  const eligible = lines.filter((l) => isLineEligible(promo, l));
  const totals = eligible.map((l) => mulQty(l.unitPrice, l.quantity));
  const eligibleSubtotal = sum(totals);
  if (eligibleSubtotal <= 0) return { ok: false, reason: "nothing_eligible" };
  if (promo.minOrder !== null && eligibleSubtotal < promo.minOrder)
    return { ok: false, reason: "below_minimum" };

  const raw = promo.kind === "PERCENT" ? percentOfBps(eligibleSubtotal, promo.value) : promo.value;
  const capped = promo.maxDiscount === null ? raw : Math.min(raw, promo.maxDiscount);
  const discount = Math.min(capped, eligibleSubtotal);
  if (discount < 1) return { ok: false, reason: "nothing_eligible" };

  const parts = allocate(discount, totals);
  return {
    ok: true,
    code: promo.code,
    kind: promo.kind,
    discount,
    eligibleSubtotal,
    shares: eligible.map((l, i) => ({ productId: l.productId, amount: parts[i] ?? 0 })),
  };
}
