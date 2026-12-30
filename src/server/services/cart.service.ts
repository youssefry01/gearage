import {
  mergeCartLines,
  priceCart,
  sanitizeLines,
  MAX_CART_LINES,
  type CartLineInput,
  type CartLineView,
  type CartProduct,
  withPromoDiscount,
  type CartTotals,
  type MergeSummary,
} from "@/domain/cart";
import { isGovernorateCode } from "@/domain/egypt-governorates";
import { orderKindOf, type OrderKind } from "@/domain/order";
import { policies } from "@/domain/rate-limit";
import { MAX_LINE_QUANTITY, purchasableLimit } from "@/domain/stock";
import { AppError } from "@/lib/errors";
import { isDemoCatalog } from "@/lib/demo-catalog";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/cart.repository";
import { enforceLimit } from "@/server/services/enforce-limit";
import { checkPromo, type PromoView } from "@/server/services/promo.service";
import { quoteShippingFor } from "@/server/services/shipping.service";
import { publicImageUrl } from "@/server/storage/public-url";

/**
 * The cart (ADR 0031). Two kinds of cart share one pricing path:
 *  - a SIGNED-IN person's cart lives in the database (one per person); every function here takes the user id from the
 *    session (passed by an `authedAction` or a route handler) and every query is scoped by it, so there is no id of
 *    another person's cart or line to guess (no IDOR);
 *  - a GUEST's cart lives in the browser (product ids, quantities, the price last seen); it is sent here only to be
 *    priced, and nothing about it is stored.
 * Prices, titles and stock are ALWAYS read fresh, and nothing is reserved (ADR 0008): checkout re-validates and
 * decrements stock atomically. Nothing changes silently: every difference between what the shopper asked for and what
 * they will get is a field on the view (status, priceChange) that the UI turns into a note.
 */

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();

const issue = (code: "NOT_FOUND" | "CONFLICT", message: string, why: string) =>
  new AppError(code, message, { details: { issue: why } });

export type DeliveryView =
  /** No governorate chosen yet, or nothing in the cart to deliver: no fee is shown. */
  | { status: "none" }
  | {
      status: "ok";
      governorate: string;
      fee: number;
      baseFee: number;
      waived: boolean;
      etaMinDays: number;
      etaMaxDays: number;
      amountToFreeShipping: number | null;
    }
  | { status: "unavailable"; governorate: string; reason: "no_zone" | "unknown_governorate" }
  /** The fee could not be calculated (a database error): the cart says so and never guesses. */
  | { status: "error"; governorate: string };

export type CartView = {
  mode: "user" | "guest";
  lines: CartLineView[];
  totals: CartTotals;
  /** Units of each kind in the whole cart. Goods and gift cards are checked out apart (ADR 0059). */
  kinds: Record<OrderKind, number>;
  /** Guest product ids that do not exist (the browser removes them from its list). Always empty for a signed-in cart. */
  unknownIds: string[];
  delivery: DeliveryView;
  /** The promo code check. `totals.goodsTotal` already has an applied code's discount taken off. */
  promo: PromoView;
  /** True while the catalog and the delivery figures are illustrative (CATALOG_DEMO_NOTICE): the UI says "estimate". */
  estimateOnly: boolean;
};

const toCartProduct = (r: repo.CartProductRow): CartProduct => ({
  productId: r.productId,
  type: r.type,
  slug: r.slug,
  categoryPath: r.categoryPath,
  titleEn: r.titleEn,
  titleAr: r.titleAr,
  brandNameEn: r.brandNameEn,
  brandNameAr: r.brandNameAr,
  imageUrl: r.imageKey ? publicImageUrl(r.imageKey) : null,
  imageAltEn: r.imageAltEn,
  imageAltAr: r.imageAltAr,
  visible: r.visible,
  effectivePrice: r.effectivePrice,
  listTotal: r.listTotal,
  compareAtPrice: r.compareAtPrice,
  available: r.available,
  ordersPaused: r.ordersPaused,
  lowStockThreshold: r.lowStockThreshold,
});

async function loadProducts(ids: readonly string[]): Promise<Map<string, CartProduct>> {
  const rows = await repo.findCartProducts(ids);
  return new Map(rows.map((r) => [r.productId, toCartProduct(r)]));
}

async function deliveryFor(
  governorate: string | null,
  goodsLines: number,
  goodsTotal: number,
): Promise<DeliveryView> {
  if (!governorate || goodsLines === 0) return { status: "none" };
  if (!isGovernorateCode(governorate))
    return { status: "unavailable", governorate, reason: "unknown_governorate" };
  try {
    // The free-shipping threshold is compared with the goods total AFTER item discounts AND the promo code, BEFORE
    // delivery (ADR 0030 item 4, ADR 0032 item 7). `goodsTotal` is already the discounted one, without gift cards, which
    // are not delivered: this is the single place the figure reaches the quote.
    const quote = await quoteShippingFor(governorate, goodsTotal);
    if (quote.status === "unavailable")
      return { status: "unavailable", governorate, reason: quote.reason };
    return {
      status: "ok",
      governorate,
      fee: quote.fee,
      baseFee: quote.baseFee,
      waived: quote.waived,
      etaMinDays: quote.etaMinDays,
      etaMaxDays: quote.etaMaxDays,
      amountToFreeShipping: quote.amountToFreeShipping,
    };
  } catch (error) {
    // A fee never silently defaults (ADR 0030 item 5).
    logger.error("cart_delivery_quote_failed", { err: error });
    return { status: "error", governorate };
  }
}

/**
 * The priced cart. `userId` null means a guest, whose lines come from `guestLines`. A signed-in person's own cart is
 * used whatever `guestLines` says (the guest list is ignored, never trusted over the account).
 */
export async function getCartView(input: {
  userId: string | null;
  guestLines: readonly CartLineInput[];
  governorate: string | null;
  /** The code the shopper typed (any case), or null. Never trusted: it is normalized and looked up. */
  promoCode?: string | null;
  /** The per-IP verdict for code checks (the route computes it). */
  promoIpLimited?: boolean;
  /** Only this kind of line: what one checkout is about. */
  kind?: OrderKind;
}): Promise<CartView> {
  const lines = input.userId
    ? await repo.listItemsForUser(input.userId)
    : sanitizeLines(input.guestLines);
  const products = await loadProducts(lines.map((l) => l.productId));
  const kindOf = (productId: string) => orderKindOf(products.get(productId)?.type ?? "PHYSICAL");
  const priced = priceCart(
    input.kind ? lines.filter((l) => kindOf(l.productId) === input.kind) : lines,
    products,
  );
  const kinds = { goods: 0, codes: 0 };
  for (const l of lines) if (products.has(l.productId)) kinds[kindOf(l.productId)] += l.quantity;
  const promoLines = priced.lines.flatMap((l) => {
    const p = products.get(l.productId);
    return l.quantity > 0 && p
      ? [
          {
            productId: l.productId,
            type: l.type,
            categoryPath: p.categoryPath,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
          },
        ]
      : [];
  });
  const promo = await checkPromo({
    rawCode: input.promoCode ?? null,
    userId: input.userId,
    lines: promoLines,
    ipLimited: input.promoIpLimited ?? false,
  });
  const totals = promo.evaluation
    ? withPromoDiscount(priced.totals, promo.evaluation.discount)
    : priced.totals;
  const codes = priced.lines.filter((l) => l.type === "GIFT_CARD" && l.quantity > 0);
  const delivery = await deliveryFor(
    input.governorate,
    totals.purchasableLines - codes.length,
    totals.goodsTotal - codes.reduce((n, l) => n + l.lineTotal, 0),
  );
  return {
    mode: input.userId ? "user" : "guest",
    lines: priced.lines,
    totals,
    kinds,
    unknownIds: input.userId ? [] : priced.unknownIds,
    delivery,
    promo: promo.view,
    // About the delivery fee, which gift cards do not have.
    estimateOnly:
      isDemoCatalog() &&
      (priced.lines.length === 0 || priced.lines.some((l) => l.type !== "GIFT_CARD")),
  };
}

/** Units in the signed-in cart as stored: the header badge. */
export const getCartUnits = (userId: string): Promise<number> => repo.countUnitsForUser(userId);

async function currentProduct(productId: string): Promise<CartProduct> {
  const row = (await repo.findCartProducts([productId]))[0];
  if (!row || !row.visible)
    throw issue("NOT_FOUND", "Product not available", "product_unavailable");
  return toCartProduct(row);
}

export type LineOutcome = {
  /** Units in the cart for this product after the change. */
  quantity: number;
  /** True when less than asked for was applied because of stock or the per-line cap. */
  capped: boolean;
  /** The most that can be bought right now. */
  max: number;
};

/**
 * Adds units of a product. Existing units stay (the new ones are added, then the line is capped by what is available
 * and by 10). `seenPrice` is the price the shopper saw on the page; it only feeds the "Price changed" note.
 */
export async function addToCart(
  userId: string,
  input: { productId: string; quantity: number; seenPrice: number | null },
  deps: Deps = {},
): Promise<LineOutcome> {
  const now = clock(deps);
  await enforceLimit(policies.cartWriteUser, userId);
  const product = await currentProduct(input.productId);
  const max = purchasableLimit(product.available);
  if (max === 0) throw issue("CONFLICT", "Out of stock", "out_of_stock");
  return getDb().$transaction(async (tx) => {
    const cartId = await repo.lockCart(userId, now, tx);
    const existing = await repo.getItem(cartId, input.productId, tx);
    if (!existing && (await repo.countItems(cartId, tx)) >= MAX_CART_LINES)
      throw issue("CONFLICT", "Cart is full", "cart_full");
    const wanted = (existing?.quantity ?? 0) + input.quantity;
    const quantity = Math.min(wanted, max);
    await repo.upsertItem(
      cartId,
      {
        productId: input.productId,
        quantity,
        seenPrice: input.seenPrice ?? existing?.seenPrice ?? product.effectivePrice,
      },
      now,
      tx,
    );
    return { quantity, capped: quantity < wanted, max };
  });
}

/** Sets the quantity of a line that is already in the cart (1..10, capped by stock). */
export async function setLineQuantity(
  userId: string,
  productId: string,
  quantity: number,
  deps: Deps = {},
): Promise<LineOutcome> {
  const now = clock(deps);
  await enforceLimit(policies.cartWriteUser, userId);
  // A hidden product's line can still be removed, but its quantity cannot be changed.
  const product = await currentProduct(productId);
  const max = purchasableLimit(product.available);
  if (max === 0) throw issue("CONFLICT", "Out of stock", "out_of_stock");
  return getDb().$transaction(async (tx) => {
    const cartId = await repo.lockCart(userId, now, tx);
    const existing = await repo.getItem(cartId, productId, tx);
    if (!existing) throw issue("NOT_FOUND", "Line not found", "line_not_found");
    const next = Math.min(quantity, max, MAX_LINE_QUANTITY);
    await repo.upsertItem(cartId, { ...existing, quantity: next }, now, tx);
    return { quantity: next, capped: next < quantity, max };
  });
}

/** Removes a line. Removing a line that is not there is not an error (a double click, two tabs). */
export async function removeLine(
  userId: string,
  productId: string,
  deps: Deps = {},
): Promise<{ removed: boolean }> {
  const now = clock(deps);
  await enforceLimit(policies.cartWriteUser, userId);
  return getDb().$transaction(async (tx) => {
    const cartId = await repo.lockCart(userId, now, tx);
    return { removed: await repo.deleteItem(cartId, productId, now, tx) };
  });
}

/**
 * "Got it" on a line's note: the stored price becomes today's price and the stored quantity becomes what is available.
 * That is the only way a note goes away, so nothing a shopper has not seen is ever cleared for them.
 */
export async function acknowledgeLine(
  userId: string,
  productId: string,
  deps: Deps = {},
): Promise<{ acknowledged: boolean }> {
  const now = clock(deps);
  await enforceLimit(policies.cartWriteUser, userId);
  const row = (await repo.findCartProducts([productId]))[0];
  return getDb().$transaction(async (tx) => {
    const cartId = await repo.lockCart(userId, now, tx);
    const existing = await repo.getItem(cartId, productId, tx);
    if (!existing || !row || !row.visible) return { acknowledged: false };
    const max = purchasableLimit(row.available);
    await repo.upsertItem(
      cartId,
      {
        productId,
        quantity: max === 0 ? existing.quantity : Math.min(existing.quantity, max),
        seenPrice: row.effectivePrice,
      },
      now,
      tx,
    );
    return { acknowledged: true };
  });
}

/**
 * Merges the browser's cart into the account's at sign-in (larger quantity per product, capped by stock and 10, at most
 * 50 lines; see `mergeCartLines`). Safe to call twice: the second call changes nothing. Returns what happened, so the
 * cart page can say so, and the units now in the cart.
 */
export async function mergeGuestCart(
  userId: string,
  guestLines: readonly CartLineInput[],
  deps: Deps = {},
): Promise<{ summary: MergeSummary; units: number }> {
  const now = clock(deps);
  await enforceLimit(policies.cartMergeUser, userId);
  const guest = sanitizeLines(guestLines);
  const products = await repo.findCartProducts(guest.map((l) => l.productId));
  const caps = new Map(
    products.map((r) => [r.productId, r.visible ? purchasableLimit(r.available) : 0] as const),
  );
  return getDb().$transaction(async (tx) => {
    const cartId = await repo.lockCart(userId, now, tx);
    const server = await repo.listItems(cartId, tx);
    const { lines, summary } = mergeCartLines(server, guest, caps);
    const before = new Map(server.map((l) => [l.productId, l]));
    for (const [i, line] of lines.entries()) {
      const old = before.get(line.productId);
      if (old && old.quantity === line.quantity && old.seenPrice === line.seenPrice) continue;
      // Lines are listed by creation time: one millisecond apart keeps the order the shopper added them in.
      await repo.upsertItem(cartId, line, new Date(now.getTime() + i), tx);
    }
    return { summary, units: lines.reduce((n, l) => n + l.quantity, 0) };
  });
}
