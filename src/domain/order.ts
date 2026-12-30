/**
 * Orders (ADR 0033). Pure: no I/O, no framework. Money is integer piastres, only through `domain/money`.
 *
 * Two things live here:
 *  1. The STATUS MACHINE: which status may follow which, and what a shopper may do on their own.
 *  2. The SNAPSHOT BUILDER: it turns priced cart lines (plus the promo's share per line) into the order's lines and their
 *     parts. A bundle line is one item to the shopper but is stored per component: the line's price, promo share, VAT and
 *     cost are allocated to the components by list value (largest remainder), so every figure sums exactly and a returned
 *     GPU can be refunded and restocked on its own. A physical line has exactly one part, itself.
 *  The database re-checks every sum when the order commits (migration `20261201000000_orders`), so a bug here can never
 *  store a wrong total.
 */
import { allocateToComponents } from "./pricing";
import { mulQty, sum, vatFromGross, VAT_RATE_BPS, type Piastres, type VatClass } from "./money";

// --- Status machine ----------------------------------------------------------------------------------------------

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * pending -> confirmed -> packed -> shipped -> delivered, with cancel allowed until the parcel leaves (pending,
 * confirmed, packed) and "returned" for a parcel that came back (refused at the door) or was returned after delivery.
 * CANCELLED and RETURNED are final. A COD order starts PENDING (stock already taken, nothing paid). An order of gift cards
 * has no parcel: it goes from pending straight to delivered (`deliversAtOnce`), and never back.
 */
const NEXT: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

export const canTransition = (from: OrderStatus, to: OrderStatus): boolean =>
  NEXT[from].includes(to);

/** Gift cards (ADR 0059): the only order that may skip the parcel's steps, and only when it holds nothing else. */
export const deliversAtOnce = (o: { digital: boolean; status: OrderStatus }): boolean =>
  o.digital && o.status === "PENDING";

export const nextStatuses = (from: OrderStatus, digital = false): readonly OrderStatus[] =>
  digital ? (from === "PENDING" ? ["DELIVERED", "CANCELLED"] : []) : NEXT[from];

export const isFinalStatus = (status: OrderStatus): boolean => NEXT[status].length === 0;

/** Statuses from which the stock taken at order creation is still the order's to give back by cancelling. */
export const isCancellableStatus = (status: OrderStatus): boolean =>
  canTransition(status, "CANCELLED");

/** The order's payment state (AWAITING, ABANDONED and REFUND_DUE belong to card orders). */
export type PaymentStatus =
  "UNPAID" | "PAID" | "AWAITING" | "ABANDONED" | "REFUND_DUE" | "REFUNDED";

/**
 * What the SHOPPER may cancel on their own: only an order nobody has started working on (PENDING). A paid card order can
 * be cancelled too: it becomes REFUND_DUE and the money is sent back (ADR 0044).
 * After PENDING, staff decide, because a confirmed order may already be picked from a shelf or promised to a courier.
 */
export const customerCanCancel = (
  status: OrderStatus,
  paymentStatus: PaymentStatus = "UNPAID",
): boolean =>
  status === "PENDING" &&
  (paymentStatus === "UNPAID" || paymentStatus === "AWAITING" || paymentStatus === "PAID");

/** An order holds goods, or gift cards, never both (ADR 0059): gift cards have no address and are paid first. */
export type OrderKind = "goods" | "codes";
export const orderKindOf = (type: LineSource["type"]): OrderKind =>
  type === "GIFT_CARD" ? "codes" : "goods";

// --- Snapshot builder --------------------------------------------------------------------------------------------

/** One part of a bundle, or the product itself, as it is at purchase time. */
export type PartSource = {
  productId: string;
  sku: string;
  titleEn: string;
  titleAr: string;
  /** The part's list price (VAT-inclusive); the weight its share of a bundle's price is allocated by. */
  unitPrice: Piastres;
  /** Unit cost; null when unknown. */
  unitCost: Piastres | null;
  taxClass: VatClass;
  warrantyMonths: number;
  /** Units per ONE of the line (a bundle's component quantity; 1 for a physical product). */
  quantity: number;
};

export type LineSource = {
  productId: string;
  type: "PHYSICAL" | "BUNDLE" | "GIFT_CARD" | "DIGITAL";
  sku: string;
  titleEn: string;
  titleAr: string;
  brandEn: string | null;
  brandAr: string | null;
  /** The price of one unit the shopper pays, after item-level discounts, before the promo code. */
  unitPrice: Piastres;
  quantity: number;
  /** A bundle's components (at least one). A physical line passes `[self]`; see `selfPart`. */
  parts: readonly PartSource[];
};

export type PartSnapshot = {
  productId: string;
  sku: string;
  titleEn: string;
  titleAr: string;
  quantity: number;
  allocatedSubtotal: Piastres;
  promoShare: Piastres;
  allocatedTotal: Piastres;
  vatAmount: Piastres;
  costTotal: Piastres | null;
  warrantyMonths: number;
  sortOrder: number;
};

export type LineSnapshot = {
  productId: string;
  type: LineSource["type"];
  sku: string;
  titleEn: string;
  titleAr: string;
  brandEn: string | null;
  brandAr: string | null;
  quantity: number;
  unitPrice: Piastres;
  lineSubtotal: Piastres;
  promoShare: Piastres;
  lineTotal: Piastres;
  vatAmount: Piastres;
  /** A bundle has no single warranty (each part keeps its own): 0. */
  warrantyMonths: number;
  sortOrder: number;
  parts: PartSnapshot[];
};

/** The one-part list of a physical product (itself). */
export const selfPart = (p: Omit<PartSource, "quantity"> & { quantity?: number }): PartSource => ({
  ...p,
  quantity: p.quantity ?? 1,
});

/**
 * Builds the order's lines. `promoShares` maps a product id to the promo discount that line received (missing = 0); the
 * shares come from `evaluatePromo` and add up to the discount exactly. Everything is allocated with `allocate`, so:
 *   sum(part.allocatedSubtotal) = line.lineSubtotal, sum(part.promoShare) = line.promoShare, sum(part.vatAmount) = line.vatAmount.
 */
export function buildLineSnapshots(
  lines: readonly LineSource[],
  promoShares: ReadonlyMap<string, Piastres>,
): LineSnapshot[] {
  return lines.map((line, index) => {
    if (line.parts.length === 0) throw new Error(`line ${line.productId} has no parts`);
    const lineSubtotal = mulQty(line.unitPrice, line.quantity);
    const promoShare = promoShares.get(line.productId) ?? 0;
    if (promoShare < 0 || promoShare > lineSubtotal)
      throw new Error(`promo share ${promoShare} is outside the line (${lineSubtotal})`);

    const weights = line.parts.map((p) => ({
      productId: p.productId,
      quantity: p.quantity,
      unitPrice: p.unitPrice,
    }));
    // One part: the part IS the line. Several: allocate by list value, price and promo with the same weights.
    const priceShares = allocateToComponents(lineSubtotal, weights, line.quantity);
    const promoParts = allocateToComponents(promoShare, weights, line.quantity);

    const parts: PartSnapshot[] = line.parts.map((p, i) => {
      const allocatedSubtotal = priceShares[i]?.amount ?? 0;
      const partPromo = promoParts[i]?.amount ?? 0;
      const allocatedTotal = allocatedSubtotal - partPromo;
      const units = p.quantity * line.quantity;
      return {
        productId: p.productId,
        sku: p.sku,
        titleEn: p.titleEn,
        titleAr: p.titleAr,
        quantity: units,
        allocatedSubtotal,
        promoShare: partPromo,
        allocatedTotal,
        vatAmount: vatFromGross(allocatedTotal, VAT_RATE_BPS[p.taxClass]),
        costTotal: p.unitCost === null ? null : mulQty(p.unitCost, units),
        warrantyMonths: p.warrantyMonths,
        sortOrder: i,
      };
    });

    return {
      productId: line.productId,
      type: line.type,
      sku: line.sku,
      titleEn: line.titleEn,
      titleAr: line.titleAr,
      brandEn: line.brandEn,
      brandAr: line.brandAr,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineSubtotal,
      promoShare,
      lineTotal: lineSubtotal - promoShare,
      vatAmount: sum(parts.map((p) => p.vatAmount)),
      warrantyMonths: line.type === "BUNDLE" ? 0 : (line.parts[0]?.warrantyMonths ?? 0),
      sortOrder: index,
      parts,
    };
  });
}

export type OrderMoney = {
  subtotal: Piastres;
  promoDiscount: Piastres;
  shippingFee: Piastres;
  total: Piastres;
  vatTotal: Piastres;
};

/** The order's money from its lines and the delivery fee: goods - promo + delivery = total. */
export function orderMoney(lines: readonly LineSnapshot[], shippingFee: Piastres): OrderMoney {
  const subtotal = sum(lines.map((l) => l.lineSubtotal));
  const promoDiscount = sum(lines.map((l) => l.promoShare));
  return {
    subtotal,
    promoDiscount,
    shippingFee,
    total: subtotal - promoDiscount + shippingFee,
    vatTotal: sum(lines.map((l) => l.vatAmount)),
  };
}

/** Physical units to give back when an order is cancelled: its parts' units, aggregated per product, ascending id. */
export function restockEntries(
  parts: readonly { productId: string | null; quantity: number }[],
): { productId: string; quantity: number }[] {
  const byProduct = new Map<string, number>();
  for (const p of parts) {
    if (p.productId === null) continue;
    byProduct.set(p.productId, (byProduct.get(p.productId) ?? 0) + p.quantity);
  }
  return [...byProduct.entries()]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0));
}
