/**
 * The cart (ADR 0031). Pure: no I/O, no framework.
 *
 * A cart line is a product id and a wanted quantity. Everything else (price, title, stock) is read fresh when the cart
 * is shown, and `priceCart` turns that fresh data into what the shopper sees: a status per line, honest totals and
 * the notes that explain every change (a price that moved, a quantity that was reduced, a product that is gone).
 * Nothing is reserved: a cart is a wish list with arithmetic; checkout re-validates and decrements stock
 * atomically (ADR 0008). Money is integer piastres, only through `domain/money`.
 */
import { cardSavings } from "./listing";
import { mulQty, sum, type Piastres } from "./money";
import { MAX_LINE_QUANTITY, purchasableLimit, stockLevel, type StockLevel } from "./stock";

/** At most this many different products in one cart (enforced by the service under the cart's row lock). */
export const MAX_CART_LINES = 50;

/** What a cart stores per line, in the browser and in the database alike. */
export type CartLineInput = {
  productId: string;
  /** Wanted units, 1..MAX_LINE_QUANTITY. */
  quantity: number;
  /** The price the shopper last saw, in piastres; null when unknown. Display only (the "Price changed" note). */
  seenPrice: Piastres | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isProductId = (value: string): boolean => UUID.test(value);

/** A quantity from outside (storage, a request): an integer 1..10, or null. */
export function cleanQuantity(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_LINE_QUANTITY
    ? value
    : null;
}

function cleanPrice(value: unknown): Piastres | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 2_147_483_647
    ? value
    : null;
}

/**
 * Makes a list of lines safe: valid ids only, valid quantities only, one line per product (the first wins), at most
 * MAX_CART_LINES. Used on everything that comes from outside (localStorage, query strings, request bodies).
 */
export function sanitizeLines(raw: readonly unknown[]): CartLineInput[] {
  const seen = new Set<string>();
  const out: CartLineInput[] = [];
  for (const item of raw) {
    if (out.length >= MAX_CART_LINES) break;
    if (typeof item !== "object" || item === null) continue;
    const r = item as Record<string, unknown>;
    const id = typeof r.productId === "string" ? r.productId.toLowerCase() : "";
    const quantity = cleanQuantity(r.quantity);
    if (!isProductId(id) || quantity === null || seen.has(id)) continue;
    seen.add(id);
    out.push({ productId: id, quantity, seenPrice: cleanPrice(r.seenPrice) });
  }
  return out;
}

/** `id.qty` or `id.qty.price`, comma separated: how a guest's lines travel in the query string of GET /api/cart. */
export function serializeLines(lines: readonly CartLineInput[]): string {
  return lines
    .map((l) => `${l.productId}.${l.quantity}${l.seenPrice === null ? "" : `.${l.seenPrice}`}`)
    .join(",");
}

export function parseLines(param: string | null | undefined): CartLineInput[] {
  if (!param || param.length > 4000) return [];
  const raw = param.split(",").slice(0, MAX_CART_LINES * 2);
  return sanitizeLines(
    raw.map((part) => {
      const [productId, q, p] = part.split(".");
      return {
        productId,
        quantity: /^\d{1,2}$/.test(q ?? "") ? Number(q) : null,
        seenPrice: p !== undefined && /^\d{1,10}$/.test(p) ? Number(p) : null,
      };
    }),
  );
}

// --- Merge at sign-in ---------------------------------------------------------------------------------------------

export type MergeSummary = {
  /** Products that were only in the guest cart and now are in the account's cart. */
  added: number;
  /** Products in both carts where the guest's larger quantity won. */
  raised: number;
  /** Lines whose quantity was lowered because of stock (or the per-line cap). */
  reduced: number;
  /** Guest lines left out: unknown products, or the cart was full. */
  dropped: number;
};

/**
 * Combines the account's cart with the guest's cart at sign-in (owner decision, docs/HISTORY.md 16 item 25):
 *  - per product the LARGER quantity wins, never the sum (signing in twice, or on two devices, must not double a cart);
 *  - a line the guest touched is capped by what is available and by 10; a sold-out product keeps one unit so the line
 *    stays visible as "out of stock" instead of vanishing; the account's own untouched lines are never changed;
 *  - the guest's product ids that do not exist are dropped; at most MAX_CART_LINES lines (the account's first).
 * `caps` maps every EXISTING product id to its purchasable limit (domain/stock `purchasableLimit`).
 */
export function mergeCartLines(
  server: readonly CartLineInput[],
  guest: readonly CartLineInput[],
  caps: ReadonlyMap<string, number>,
): { lines: CartLineInput[]; summary: MergeSummary } {
  const summary: MergeSummary = { added: 0, raised: 0, reduced: 0, dropped: 0 };
  const result = new Map<string, CartLineInput>(server.map((l) => [l.productId, { ...l }]));
  for (const g of guest) {
    const cap = caps.get(g.productId);
    if (cap === undefined) {
      summary.dropped += 1;
      continue;
    }
    const existing = result.get(g.productId);
    if (!existing && result.size >= MAX_CART_LINES) {
      summary.dropped += 1;
      continue;
    }
    const wanted = Math.max(existing?.quantity ?? 0, g.quantity);
    const quantity = Math.min(wanted, Math.max(1, Math.min(cap, MAX_LINE_QUANTITY)));
    if (quantity < wanted) summary.reduced += 1;
    if (!existing) summary.added += 1;
    else if (g.quantity > existing.quantity && quantity > existing.quantity) summary.raised += 1;
    // The price note follows the quantity that won; on a tie the account's own record stays.
    const guestWins = !existing || g.quantity > existing.quantity;
    result.set(g.productId, {
      productId: g.productId,
      quantity,
      seenPrice: guestWins ? (g.seenPrice ?? existing?.seenPrice ?? null) : existing.seenPrice,
    });
  }
  return { lines: [...result.values()], summary };
}

// --- Pricing a cart -----------------------------------------------------------------------------------------------

/** One product as the database knows it right now. */
export type CartProduct = {
  productId: string;
  type: "PHYSICAL" | "BUNDLE" | "GIFT_CARD" | "DIGITAL";
  slug: string;
  /** Category path (`components/gpus`), for category-restricted promo codes. Never shown. */
  categoryPath: string;
  titleEn: string;
  titleAr: string;
  brandNameEn: string | null;
  brandNameAr: string | null;
  imageUrl: string | null;
  imageAltEn: string | null;
  imageAltAr: string | null;
  /** The shopper may see this product (active, not deleted, category and brand active). */
  visible: boolean;
  effectivePrice: Piastres;
  listTotal: Piastres;
  compareAtPrice: Piastres | null;
  /** null = not stock-tracked. */
  available: number | null;
  ordersPaused: boolean;
  lowStockThreshold: number;
};

export type CartLineStatus =
  /** Bought as asked. */
  | "ok"
  /** Less is available than asked: the quantity shown (and totalled) was reduced. */
  | "reduced"
  /** Visible but none available. Kept in the cart, left out of the total. */
  | "out_of_stock"
  /** No longer sold (archived, hidden or deleted). Kept in the cart, left out of the total. */
  | "unavailable";

export type CartLineView = {
  productId: string;
  type: CartProduct["type"];
  /** Null when the product page no longer exists for shoppers. */
  slug: string | null;
  title: { en: string; ar: string };
  brand: { en: string; ar: string } | null;
  image: { url: string; alt: { en: string; ar: string } } | null;
  status: CartLineStatus;
  /** What the shopper asked for (the stored quantity). */
  requestedQuantity: number;
  /** What is totalled: min(requested, available, 10); 0 for out_of_stock and unavailable. */
  quantity: number;
  /** The most the picker offers; 0 when nothing can be bought. */
  maxQuantity: number;
  unitPrice: Piastres;
  /** "Was" price: compare-at (physical) or the parts total (bundle); null when not higher than the price. */
  wasPrice: Piastres | null;
  lineTotal: Piastres;
  /** The price the shopper last saw, when it differs from today's. */
  priceChange: { from: Piastres; to: Piastres } | null;
  stockLevel: StockLevel;
  available: number | null;
};

export type CartTotals = {
  /** Units that are totalled (not the stored quantities). */
  itemCount: number;
  /** Lines that are totalled. */
  purchasableLines: number;
  /** After item-level discounts (sale prices), before any promo code and before delivery. */
  subtotal: Piastres;
  /** What the applied promo code takes off (0 when none). Set by `withPromoDiscount`; `priceCart` leaves it 0. */
  promoDiscount: Piastres;
  /**
   * After item-level discounts AND the promo code, before delivery: what the free-shipping threshold is compared with
   * (ADR 0030 item 4, ADR 0032 item 7). Equal to `subtotal` until `withPromoDiscount` is applied.
   */
  goodsTotal: Piastres;
  /** What the shopper saves versus the "was" prices, on the totalled lines. */
  savings: Piastres;
  /** True when any line carries a note the shopper has not acknowledged (price changed, reduced, unavailable). */
  hasNotes: boolean;
};

export type PricedCart = { lines: CartLineView[]; totals: CartTotals; unknownIds: string[] };

/** Prices a cart from fresh product data. Lines keep the order given; unknown product ids are returned, not shown. */
export function priceCart(
  inputs: readonly CartLineInput[],
  products: ReadonlyMap<string, CartProduct>,
): PricedCart {
  const lines: CartLineView[] = [];
  const unknownIds: string[] = [];
  for (const input of inputs) {
    const p = products.get(input.productId);
    if (!p) {
      unknownIds.push(input.productId);
      continue;
    }
    const maxQuantity = p.visible ? purchasableLimit(p.available) : 0;
    const requested = Math.min(Math.max(1, Math.floor(input.quantity)), MAX_LINE_QUANTITY);
    const quantity = Math.min(requested, maxQuantity);
    const status: CartLineStatus = !p.visible
      ? "unavailable"
      : maxQuantity === 0
        ? "out_of_stock"
        : quantity < requested
          ? "reduced"
          : "ok";
    const savings = cardSavings(p);
    lines.push({
      productId: p.productId,
      type: p.type,
      slug: p.visible ? p.slug : null,
      title: { en: p.titleEn, ar: p.titleAr },
      brand: p.brandNameEn ? { en: p.brandNameEn, ar: p.brandNameAr ?? p.brandNameEn } : null,
      image: p.imageUrl
        ? {
            url: p.imageUrl,
            alt: { en: p.imageAltEn ?? p.titleEn, ar: p.imageAltAr ?? p.titleAr },
          }
        : null,
      status,
      requestedQuantity: requested,
      quantity,
      maxQuantity,
      unitPrice: p.effectivePrice,
      wasPrice: savings ? p.effectivePrice + savings.amount : null,
      lineTotal: mulQty(p.effectivePrice, quantity),
      priceChange:
        p.visible && input.seenPrice !== null && input.seenPrice !== p.effectivePrice
          ? { from: input.seenPrice, to: p.effectivePrice }
          : null,
      stockLevel: p.visible ? stockLevel(p.available, p.lowStockThreshold, p.ordersPaused) : "out",
      available: p.available,
    });
  }
  const bought = lines.filter((l) => l.quantity > 0);
  const totals: CartTotals = {
    itemCount: bought.reduce((n, l) => n + l.quantity, 0),
    purchasableLines: bought.length,
    subtotal: sum(bought.map((l) => l.lineTotal)),
    promoDiscount: 0,
    goodsTotal: sum(bought.map((l) => l.lineTotal)),
    savings: sum(
      bought.map((l) => (l.wasPrice === null ? 0 : mulQty(l.wasPrice - l.unitPrice, l.quantity))),
    ),
    hasNotes: lines.some((l) => l.status !== "ok" || l.priceChange !== null),
  };
  return { lines, totals, unknownIds };
}

/** The totals after a promo code took `discount` off the goods (never below zero). The ONE place `goodsTotal` changes. */
export function withPromoDiscount(totals: CartTotals, discount: Piastres): CartTotals {
  const promoDiscount = Math.min(Math.max(0, discount), totals.subtotal);
  return { ...totals, promoDiscount, goodsTotal: totals.subtotal - promoDiscount };
}
