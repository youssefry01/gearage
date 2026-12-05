import { Prisma } from "@/generated/prisma/client";
import { priceCart, type CartProduct } from "@/domain/cart";
import { currentLegalVersion } from "@/domain/legal";
import {
  buildLineSnapshots,
  customerCanCancel,
  canTransition,
  orderMoney,
  restockEntries,
  selfPart,
  type LineSource,
  type OrderStatus,
} from "@/domain/order";
import { ORDERS_PAGE_SIZE, pageCount } from "@/domain/order-view";
import { evaluatePromo, normalizePromoCode, type PromoLine } from "@/domain/promo";
import { policies } from "@/domain/rate-limit";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as cartRepo from "@/server/repositories/cart.repository";
import * as promoRepo from "@/server/repositories/promo.repository";
import * as repo from "@/server/repositories/order.repository";
import { getAddress } from "@/server/repositories/address.repository";
import { getEnv } from "@/lib/env";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enqueueEmail } from "@/server/services/email.service";
import { enforceLimit } from "@/server/services/enforce-limit";
import {
  releaseReservations,
  decrementStock,
  restockUnits,
} from "@/server/services/inventory.service";
import { redeemPromo, releasePromo } from "@/server/services/promo.service";
import { quoteShippingFor } from "@/server/services/shipping.service";

/**
 * Orders (M6b-1, ADR 0033). Cash on Delivery: placing an order takes the stock, counts the promo use, snapshots
 * everything and empties the cart in ONE transaction, so there is never an order without its stock or a taken stock
 * without its order.
 *
 * LOCK ORDER (a deadlock rule, ADR 0008 + 0032): cart row -> inventory rows (ascending product id, inside
 * `decrementStock`) -> promo code row (inside `redeemPromo`). The new order row is inserted before the stock work but
 * nobody else can see it (or wait on it) until commit. Cancelling takes: the order row -> inventory rows (ascending).
 * The two paths never hold a lock the other waits for in the opposite order.
 *
 * NEVER TRUSTED FROM THE CLIENT: the lines (read from the account's own cart, under its lock), every price, the stock,
 * the promo discount (re-evaluated from the typed code under the code's lock), the delivery fee (quoted again from the
 * address's governorate) and the total. The client sends only the address id, the code as typed, the total it SAW
 * (`expectedTotal`: if the server computes anything else the order is refused, so a price that moved is never charged
 * silently), an idempotency key and the acceptance of the terms.
 *
 * ONE generic message for a code that does not work, at checkout as in the cart (ADR 0032): `promo_unavailable`.
 */

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();

const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

const conflict = (issue: string, extra: Record<string, unknown> = {}) =>
  new AppError("CONFLICT", "The order could not be placed", { details: { issue, ...extra } });

export type PlaceOrderInput = {
  userId: string;
  addressId: string;
  /** The code as the shopper typed it (any case), or null. */
  promoCode: string | null;
  /** The total (piastres) the shopper saw on the review step. */
  expectedTotal: number;
  /** A fresh random value per checkout attempt (8 to 80 characters); a retry or double click with the same key is ONE order. */
  idempotencyKey: string;
  paymentMethod: "COD";
  /** The page language; emails about the order use it. */
  locale: "en" | "ar";
  /** The shopper ticked the terms box. Must be literally true. */
  acceptedTerms: boolean;
};

export type PlacedOrder = { orderId: string; number: number; created: boolean };

type PlacedInternal = PlacedOrder & { emailId: string | null };

const isIdempotencyConflict = (e: unknown): boolean =>
  e instanceof Prisma.PrismaClientKnownRequestError &&
  e.code === "P2002" &&
  JSON.stringify(e.meta ?? {}).includes("idempotencyKey");

/**
 * Places a Cash on Delivery order from the signed-in person's cart. Returns the order; `created: false` when the same
 * idempotency key was already used by this account (the earlier order is returned, nothing is placed twice).
 */
export async function placeCodOrder(input: PlaceOrderInput, deps: Deps = {}): Promise<PlacedOrder> {
  if (input.acceptedTerms !== true) throw conflict("terms_not_accepted");
  if (input.idempotencyKey.length < 8 || input.idempotencyKey.length > 80)
    throw new AppError("VALIDATION_FAILED", "Invalid idempotency key");
  await enforceLimit(policies.checkoutUser, input.userId);

  const earlier = await repo.findOrderByKey(input.userId, input.idempotencyKey);
  if (earlier) return { orderId: earlier.id, number: earlier.number, created: false };

  const now = clock(deps);
  try {
    const placed: PlacedInternal = await getDb().$transaction(async (tx) => {
      // 1. The person, the address and the cart (the cart's row lock also serializes two checkouts of one account).
      const user = await tx.user.findUnique({
        where: { id: input.userId },
        select: { name: true, email: true, phone: true, emailVerified: true },
      });
      if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in.");
      if (!user.emailVerified)
        throw new AppError("FORBIDDEN", "Verify your email to check out", {
          details: { issue: "email_unverified" },
        });
      const address = await getAddress(input.userId, input.addressId, tx);
      if (!address) throw conflict("address_unavailable");

      const cartId = await cartRepo.lockCart(input.userId, now, tx);
      const cartLines = await cartRepo.listItems(cartId, tx);
      if (cartLines.length === 0) throw conflict("cart_empty");

      // 2. Fresh prices and stock; every line must be exactly as asked (nothing silently reduced or dropped).
      const rows = await cartRepo.findCartProducts(
        cartLines.map((l) => l.productId),
        tx,
      );
      const products = new Map<string, CartProduct>(
        rows.map((r) => [
          r.productId,
          {
            productId: r.productId,
            type: r.type,
            slug: r.slug,
            categoryPath: r.categoryPath,
            titleEn: r.titleEn,
            titleAr: r.titleAr,
            brandNameEn: r.brandNameEn,
            brandNameAr: r.brandNameAr,
            imageUrl: null,
            imageAltEn: null,
            imageAltAr: null,
            visible: r.visible,
            effectivePrice: r.effectivePrice,
            listTotal: r.listTotal,
            compareAtPrice: r.compareAtPrice,
            available: r.available,
            lowStockThreshold: r.lowStockThreshold,
          },
        ]),
      );
      const priced = priceCart(cartLines, products);
      if (priced.unknownIds.length > 0 || priced.lines.some((l) => l.status !== "ok"))
        throw conflict("cart_changed");
      if (priced.lines.some((l) => l.type !== "PHYSICAL" && l.type !== "BUNDLE"))
        throw conflict("unsupported_product"); // gift cards and digital goods arrive with their own checkout

      const sources = await repo.findProductSources(
        priced.lines.map((l) => l.productId),
        tx,
      );
      const lineSources: LineSource[] = priced.lines.map((l) => {
        const s = sources.get(l.productId);
        if (!s) throw conflict("cart_changed");
        const parts =
          s.type === "BUNDLE"
            ? s.components
            : [
                selfPart({
                  productId: s.productId,
                  sku: s.sku,
                  titleEn: s.titleEn,
                  titleAr: s.titleAr,
                  unitPrice: l.unitPrice,
                  unitCost: s.cost,
                  taxClass: s.taxClass,
                  warrantyMonths: s.warrantyMonths,
                }),
              ];
        if (parts.length === 0) throw conflict("cart_changed");
        return {
          productId: l.productId,
          type: s.type,
          sku: s.sku,
          titleEn: s.titleEn,
          titleAr: s.titleAr,
          brandEn: s.brandEn,
          brandAr: s.brandAr,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
          parts,
        };
      });
      const promoLines: PromoLine[] = priced.lines.map((l) => ({
        productId: l.productId,
        type: l.type,
        categoryPath: products.get(l.productId)?.categoryPath ?? "",
        unitPrice: l.unitPrice,
        quantity: l.quantity,
      }));

      // 3. The promo code, from what the client TYPED. A first read (no lock) decides the figures the order is built
      //    from; `redeemPromo` below re-decides them under the code's lock and the two must agree.
      const rawCode = input.promoCode?.trim() ? input.promoCode : null;
      let shares = new Map<string, number>();
      let promoCode: string | null = null;
      let discount = 0;
      if (rawCode !== null) {
        const code = normalizePromoCode(rawCode);
        const promo = code ? await promoRepo.findPromoByCode(code, tx) : null;
        if (!promo) throw conflict("promo_unavailable");
        const usage = await promoRepo.countRedemptions(promo.id, input.userId, tx);
        const result = evaluatePromo(promo, promoLines, usage, now);
        if (!result.ok) {
          logger.info("promo_rejected_at_checkout", { reason: result.reason });
          throw conflict("promo_unavailable");
        }
        shares = new Map(result.shares.map((s) => [s.productId, s.amount]));
        promoCode = result.code;
        discount = result.discount;
      }

      // 4. Delivery from the ADDRESS's governorate, with the goods total AFTER the promo (ADR 0030 item 4).
      const goodsTotal = priced.totals.subtotal - discount;
      const quote = await quoteShippingFor(address.governorate, goodsTotal);
      if (quote.status !== "ok") throw conflict("delivery_unavailable");

      const lines = buildLineSnapshots(lineSources, shares);
      const money = orderMoney(lines, quote.fee);
      if (money.total !== input.expectedTotal)
        throw conflict("total_changed", { total: money.total });

      // 5. Insert the order (invisible to everyone until commit), then take the stock, then count the promo use.
      const order = await repo.insertOrder(
        tx,
        {
          userId: input.userId,
          customerName: user.name,
          customerEmail: user.email,
          customerPhone: user.phone,
          locale: input.locale,
          paymentMethod: input.paymentMethod,
          ship: {
            name: address.recipientName,
            phone: address.phone,
            governorate: address.governorate,
            city: address.city,
            area: address.area,
            street: address.street,
            building: address.building,
            floor: address.floor,
            apartment: address.apartment,
            landmark: address.landmark,
          },
          shippingZoneCode: quote.zoneCode,
          shippingBaseFee: quote.baseFee,
          shippingFee: quote.fee,
          shippingWaived: quote.waived,
          etaMinDays: quote.etaMinDays,
          etaMaxDays: quote.etaMaxDays,
          subtotal: money.subtotal,
          promoCode,
          promoDiscount: money.promoDiscount,
          total: money.total,
          vatTotal: money.vatTotal,
          termsVersion: currentLegalVersion("terms"),
          idempotencyKey: input.idempotencyKey,
          lines,
        },
        now,
      );

      // Aggregated across lines, locked in ascending product id, re-measured under the lock (ADR 0008). A shortage
      // throws and the whole transaction, order row included, rolls back.
      await decrementStock(
        {
          lines: priced.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
          orderId: order.id,
        },
        { tx, now },
      );

      // A price edit that committed after step 2 must not be charged silently: re-read under the stock locks.
      const fresh = await cartRepo.findCartProducts(
        priced.lines.map((l) => l.productId),
        tx,
      );
      const freshPrice = new Map(fresh.map((r) => [r.productId, r.effectivePrice]));
      if (priced.lines.some((l) => freshPrice.get(l.productId) !== l.unitPrice))
        throw conflict("total_changed");

      if (promoCode !== null) {
        const redeemed = await redeemPromo(
          tx,
          { rawCode: promoCode, userId: input.userId, orderId: order.id, lines: promoLines },
          { now: () => now },
        );
        if (redeemed.discount !== discount) throw conflict("promo_unavailable");
      }

      // The confirmation email is queued in THIS transaction: it exists if and only if the order committed, and it is
      // built from the same figures the order stored, so it cannot disagree with them (ADR 0034).
      const emailId = await enqueueEmail(
        {
          template: "order-placed",
          to: user.email,
          locale: input.locale,
          payload: {
            number: order.number,
            orderUrl: `${getEnv().APP_URL.replace(/\/+$/, "")}/${input.locale}/checkout/confirmation/${order.id}`,
            lines: lines.map((l) => ({
              title: (input.locale === "ar" ? l.titleAr : l.titleEn) || l.titleEn,
              quantity: l.quantity,
              lineTotal: l.lineSubtotal,
            })),
            subtotal: money.subtotal,
            discount: money.promoDiscount,
            shippingFee: quote.fee,
            shippingWaived: quote.waived,
            total: money.total,
            paymentMethod: input.paymentMethod,
            recipient: address.recipientName,
            address: {
              governorate: address.governorate,
              city: address.city,
              area: address.area,
              street: address.street,
              building: address.building,
              floor: address.floor,
              apartment: address.apartment,
              landmark: address.landmark,
            },
            etaMinDays: quote.etaMinDays,
            etaMaxDays: quote.etaMaxDays,
          },
        },
        { db: tx, now },
      );

      await cartRepo.clearItems(cartId, now, tx);
      return { orderId: order.id, number: order.number, created: true, emailId };
    }, TX_OPTIONS);
    logger.info("order_placed", { orderId: placed.orderId, number: placed.number });
    // Best effort after the commit; the outbox job retries anything this misses.
    if (placed.emailId) dispatchAfterResponse([placed.emailId]);
    return { orderId: placed.orderId, number: placed.number, created: placed.created };
  } catch (error) {
    // The same key already has an order (a concurrent attempt committed first, or committed while this one waited on
    // the cart lock and then found the cart empty): the answer is THAT order, whatever this attempt failed on.
    if (isIdempotencyConflict(error) || (error instanceof AppError && error.code === "CONFLICT")) {
      const winner = await repo.findOrderByKey(input.userId, input.idempotencyKey);
      if (winner) return { orderId: winner.id, number: winner.number, created: false };
    }
    // A shortage found under the stock locks: same error, plus the `issue` the checkout screen maps (a superset of
    // the details `decrementStock` set, so existing callers and tests see what they always saw).
    if (
      error instanceof AppError &&
      (error.details as { code?: string } | undefined)?.code === "INSUFFICIENT_STOCK"
    )
      throw new AppError(error.code, error.message, {
        details: { ...(error.details as object), issue: "insufficient_stock" },
        cause: error,
      });
    throw error;
  }
}

export type CancelResult = { status: "cancelled" | "already_cancelled" };

/**
 * The shopper cancels their own order while it is still PENDING. In one transaction: lock the order (the owner's only),
 * check the state machine, give the units back (`CANCEL_RESTOCK`, per component), give the promo use back, release any
 * stock reservation, record the event. Idempotent: cancelling a cancelled order changes nothing.
 * Another person's order id, or an unknown one, is NOT_FOUND (no IDOR, nothing learned).
 */
export async function cancelOrderByCustomer(
  userId: string,
  orderId: string,
  deps: Deps = {},
): Promise<CancelResult> {
  await enforceLimit(policies.orderCancelUser, userId);
  const now = clock(deps);
  return getDb().$transaction(async (tx) => {
    const order = await repo.lockOrderOfUser(tx, orderId, userId);
    if (!order) throw new AppError("NOT_FOUND", "Order not found");
    if (order.status === "CANCELLED") return { status: "already_cancelled" } as const;
    if (!customerCanCancel(order.status) || !canTransition(order.status, "CANCELLED"))
      throw new AppError("CONFLICT", "This order can no longer be cancelled", {
        details: { issue: "not_cancellable" },
      });
    await giveBackStockAndPromo(tx, orderId, now);
    await repo.markCancelled(tx, orderId, now);
    await repo.insertStatusEvent(
      tx,
      { orderId, from: order.status, to: "CANCELLED", actorId: userId, note: "customer" },
      now,
    );
    logger.info("order_cancelled", { orderId, by: "customer" });
    return { status: "cancelled" } as const;
  }, TX_OPTIONS);
}

/** Shared by the shopper's cancel and, later, staff's (M9): units back per component, the promo use back. */
async function giveBackStockAndPromo(
  tx: Parameters<typeof releasePromo>[0],
  orderId: string,
  now: Date,
): Promise<void> {
  const parts = await repo.partsOfOrder(tx, orderId);
  const entries = restockEntries(parts);
  const unlinked = parts.filter((p) => p.productId === null).length;
  if (unlinked > 0) logger.warn("order_restock_unlinked_parts", { orderId, unlinked });
  if (entries.length > 0)
    await restockUnits(entries, { reason: "CANCEL_RESTOCK", orderId }, { tx, now });
  await releaseReservations(orderId, { tx, now });
  await releasePromo(tx, orderId, { now: () => now });
}

// --- Reading -----------------------------------------------------------------------------------------------------

export type OrderSummary = {
  id: string;
  number: number;
  status: OrderStatus;
  paymentMethod: "COD" | "CARD";
  total: number;
  placedAt: Date;
  /** Units in the order (a bundle counts as its quantity, not its parts). */
  itemCount: number;
  /** The first line's titles and how many other lines there are, for the one-line summary in the list. */
  firstTitleEn: string;
  firstTitleAr: string;
  otherLines: number;
};

export type OrderPage = {
  orders: OrderSummary[];
  total: number;
  /** The page actually read (a page past the end is clamped to the last one). */
  page: number;
  pages: number;
};

/**
 * One numbered page of the person's orders, newest first. `page` is 1-based; a page past the end returns the LAST page
 * (with `page` set to it) so a stale link or a hand-typed number never shows an empty list.
 */
export async function listMyOrders(userId: string, page = 1): Promise<OrderPage> {
  const total = await repo.countOrdersOfUser(userId);
  const pages = pageCount(total);
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), pages);
  const rows =
    total === 0
      ? []
      : await repo.listOrdersOfUser(userId, {
          skip: (current - 1) * ORDERS_PAGE_SIZE,
          take: ORDERS_PAGE_SIZE,
        });
  return {
    orders: rows.map((r) => ({
      id: r.id,
      number: r.number,
      status: r.status,
      paymentMethod: r.paymentMethod,
      total: r.total,
      placedAt: r.placedAt,
      itemCount: r.items.reduce((n, i) => n + i.quantity, 0),
      firstTitleEn: r.items[0]?.titleEn ?? "",
      firstTitleAr: r.items[0]?.titleAr ?? "",
      otherLines: Math.max(0, r.items.length - 1),
    })),
    total,
    page: current,
    pages,
  };
}

/** One order with everything it snapshotted. NOT_FOUND for an unknown id and for another person's order alike. */
export async function getMyOrder(userId: string, orderId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId))
    throw new AppError("NOT_FOUND", "Order not found");
  const order = await repo.findOrderOfUser(userId, orderId);
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  return order;
}
