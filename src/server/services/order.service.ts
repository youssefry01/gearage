import type { Locale } from "@/i18n/locales";
import { localeOr } from "@/i18n/locales";
import { columnIn } from "@/i18n/text";
import { Prisma } from "@/generated/prisma/client";
import { priceCart, type CartProduct } from "@/domain/cart";
import {
  buildLineSnapshots,
  customerCanCancel,
  nextStatuses,
  orderMoney,
  restockEntries,
  orderKindOf,
  selfPart,
  type LineSource,
  type OrderKind,
  type OrderStatus,
} from "@/domain/order";
import { ORDERS_PAGE_SIZE, pageCount } from "@/domain/order-view";
import { PAYMENT_WINDOW_SECONDS, sweepCutoff, type OrderPaymentStatus } from "@/domain/payment";
import { offeredMethods, transferNote, type PaymentMethod } from "@/domain/payment-settings";
import { evaluatePromo, normalizePromoCode, type PromoLine } from "@/domain/promo";
import { policies } from "@/domain/rate-limit";
import { AppError } from "@/lib/errors";
import { formatDateTime } from "@/lib/format-datetime";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as cartRepo from "@/server/repositories/cart.repository";
import { releaseOfOrder, unitsOrderedSince } from "@/server/repositories/gift-code.repository";
import * as promoRepo from "@/server/repositories/promo.repository";
import * as repo from "@/server/repositories/order.repository";
import { getAddress } from "@/server/repositories/address.repository";
import { getEnv } from "@/lib/env";
import * as paymentRepo from "@/server/repositories/payment.repository";
import { cardPaymentsEnabled } from "@/server/payments";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enqueueEmail } from "@/server/services/email.service";
import { currentLegalLabel, recordAcceptance } from "@/server/services/legal.service";
import {
  getGiftSettings,
  getOrderingSettings,
  getPaymentSettings,
} from "@/server/services/store-settings.service";
import { enforceLimit } from "@/server/services/enforce-limit";
import { guardOrder, noteRefusedOrder } from "@/server/services/protection.service";
import {
  releaseReservations,
  decrementStock,
  reserveStock,
  restockUnits,
} from "@/server/services/inventory.service";
import { redeemPromo, releasePromo } from "@/server/services/promo.service";
import { quoteShippingFor } from "@/server/services/shipping.service";

/**
 * Orders (ADR 0033). Cash on Delivery: placing an order takes the stock, counts the promo use, snapshots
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
  /** Goods (the default) and gift cards are ordered apart (ADR 0059): an order takes only its own kind from the cart. */
  kind?: OrderKind;
  /** Where to; null for gift cards. */
  addressId: string | null;
  /** The code as the shopper typed it (any case), or null. */
  promoCode: string | null;
  /** The total (piastres) the shopper saw on the review step. */
  expectedTotal: number;
  /** A fresh random value per checkout attempt (8 to 80 characters); a retry or double click with the same key is ONE order. */
  idempotencyKey: string;
  /**
   * COD takes the stock now; CARD holds it for the payment window and takes it when the gateway confirms (ADR 0008, 0036);
   * TRANSFER holds it for the hours the owner set and takes it when staff confirm the money.
   */
  paymentMethod: PaymentMethod;
  /** The page language; emails about the order use it. */
  locale: Locale;
  /** The shopper ticked the terms box. Must be literally true. */
  acceptedTerms: boolean;
  /** Gift cards: the shopper ticked the terms for codes. */
  acceptedCodeTerms?: boolean;
};

export type PlacedOrder = { orderId: string; number: number; created: boolean };

type PlacedInternal = PlacedOrder & { emailId: string | null };

const isIdempotencyConflict = (e: unknown): boolean =>
  e instanceof Prisma.PrismaClientKnownRequestError &&
  e.code === "P2002" &&
  JSON.stringify(e.meta ?? {}).includes("idempotencyKey");

/** Cash on Delivery: stock is taken now, the confirmation email is queued now (ADR 0033, 0034). */
export async function placeCodOrder(
  input: Omit<PlaceOrderInput, "paymentMethod"> & { paymentMethod: "COD" },
  deps: Deps = {},
): Promise<PlacedOrder> {
  return placeOrder(input, deps);
}

/**
 * Card: the order is created AWAITING payment and its stock is HELD for the payment window; nothing is emailed and no
 * stock is taken until the gateway's verified callback arrives (ADR 0036). The caller then starts the payment
 * with `startCardPayment`. Refused with `card_unavailable` when no gateway is configured.
 */
export async function placeCardOrder(
  input: Omit<PlaceOrderInput, "paymentMethod"> & { paymentMethod: "CARD" },
  deps: Deps = {},
): Promise<PlacedOrder> {
  if (!cardPaymentsEnabled()) throw conflict("card_unavailable");
  return placeOrder(input, deps);
}

/**
 * Transfer: the order waits with its stock held until staff confirm that the money arrived (`transfer.service.ts`), or until
 * the hours the owner allows are over. The email says where to send it.
 */
export async function placeTransferOrder(
  input: Omit<PlaceOrderInput, "paymentMethod"> & { paymentMethod: "TRANSFER" },
  deps: Deps = {},
): Promise<PlacedOrder> {
  return placeOrder(input, deps);
}

/**
 * Places an order from the signed-in person's cart. Returns the order; `created: false` when the same idempotency key
 * was already used by this account (the earlier order is returned, nothing is placed twice).
 */
async function placeOrder(input: PlaceOrderInput, deps: Deps = {}): Promise<PlacedOrder> {
  if (input.acceptedTerms !== true) throw conflict("terms_not_accepted");
  if (input.idempotencyKey.length < 8 || input.idempotencyKey.length > 80)
    throw new AppError("VALIDATION_FAILED", "Invalid idempotency key");
  await enforceLimit(policies.checkoutUser, input.userId);

  const earlier = await repo.findOrderByKey(input.userId, input.idempotencyKey);
  if (earlier) return { orderId: earlier.id, number: earlier.number, created: false };

  const kind = input.kind ?? "goods";
  const digital = kind === "codes";
  if (digital && input.acceptedCodeTerms !== true) throw conflict("code_terms_not_accepted");
  if (!digital && input.addressId === null) throw conflict("address_unavailable");
  const [ordering, payments, gifts] = await Promise.all([
    getOrderingSettings(),
    getPaymentSettings(),
    getGiftSettings(),
  ]);
  if (ordering.paused) throw conflict("orders_paused");
  const offered = offeredMethods(payments, {
    cardReady: cardPaymentsEnabled(),
    prepaidOnly: digital,
  });
  if (!offered.includes(input.paymentMethod)) throw conflict("method_unavailable");
  const holdSeconds =
    input.paymentMethod === "TRANSFER" ? payments.transferHours * 3600 : PAYMENT_WINDOW_SECONDS;

  const now = clock(deps);
  try {
    const placed: PlacedInternal = await getDb().$transaction(async (tx) => {
      // 1. The person, the address and the cart (the cart's row lock also serializes two checkouts of one account).
      const user = await tx.user.findUnique({
        where: { id: input.userId },
        select: {
          name: true,
          email: true,
          phone: true,
          emailVerified: true,
          ordersBlockedAt: true,
        },
      });
      if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in.");
      if (!user.emailVerified)
        throw new AppError("FORBIDDEN", "Verify your email to check out", {
          details: { issue: "email_unverified" },
        });
      const address = digital ? null : await getAddress(input.userId, input.addressId!, tx);
      if (!digital && !address) throw conflict("address_unavailable");

      const cartId = await cartRepo.lockCart(input.userId, now, tx);
      const wholeCart = await cartRepo.listItems(cartId, tx);

      // 2. Fresh prices and stock; every line must be exactly as asked (nothing silently reduced or dropped).
      const rows = await cartRepo.findCartProducts(
        wholeCart.map((l) => l.productId),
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
            ordersPaused: r.ordersPaused,
            lowStockThreshold: r.lowStockThreshold,
          },
        ]),
      );
      // A product that no longer exists counts as goods, where it is reported as a changed cart.
      const cartLines = wholeCart.filter(
        (l) => orderKindOf(products.get(l.productId)?.type ?? "PHYSICAL") === kind,
      );
      if (cartLines.length === 0) throw conflict("cart_empty");
      const priced = priceCart(cartLines, products);
      if (priced.unknownIds.length > 0 || priced.lines.some((l) => l.status !== "ok"))
        throw conflict("cart_changed");
      if (priced.lines.some((l) => l.type === "DIGITAL")) throw conflict("unsupported_product");
      if (digital) {
        const units = priced.lines.reduce((n, l) => n + l.quantity, 0);
        const since = new Date(now.getTime() - 24 * 3600 * 1000);
        if (units + (await unitsOrderedSince(input.userId, since, tx)) > gifts.dailyLimit)
          throw conflict("code_limit", { limit: gifts.dailyLimit });
      }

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
      const quote = address ? await quoteShippingFor(address.governorate, goodsTotal) : null;
      if (quote && quote.status !== "ok") throw conflict("delivery_unavailable");

      const lines = buildLineSnapshots(lineSources, shares);
      const money = orderMoney(lines, quote?.fee ?? 0);
      if (money.total !== input.expectedTotal)
        throw conflict("total_changed", { total: money.total });

      await guardOrder(tx, {
        userId: input.userId,
        phone: address?.phone ?? null,
        method: input.paymentMethod,
        total: money.total,
        blocked: user.ordersBlockedAt !== null,
        cardOffered: offered.includes("CARD"),
        now,
      });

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
          paymentStatus: input.paymentMethod === "COD" ? "UNPAID" : "AWAITING",
          payBefore:
            input.paymentMethod === "TRANSFER"
              ? new Date(now.getTime() + holdSeconds * 1000)
              : null,
          ship: address && {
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
          shippingZoneCode: quote?.zoneCode ?? null,
          shippingBaseFee: quote?.baseFee ?? 0,
          shippingFee: quote?.fee ?? 0,
          shippingWaived: quote?.waived ?? false,
          etaMinDays: quote?.etaMinDays ?? null,
          etaMaxDays: quote?.etaMaxDays ?? null,
          subtotal: money.subtotal,
          promoCode,
          promoDiscount: money.promoDiscount,
          total: money.total,
          vatTotal: money.vatTotal,
          termsVersion: await currentLegalLabel("TERMS", tx, now),
          idempotencyKey: input.idempotencyKey,
          lines,
        },
        now,
      );

      // The tick box at checkout names both texts: keep the proof with the order.
      await recordAcceptance(input.userId, "CHECKOUT", tx, now);

      // Aggregated across lines, locked in ascending product id, re-measured under the lock (ADR 0008). A shortage
      // throws and the whole transaction, order row included, rolls back. COD takes the units now; an order that is
      // paid first only HOLDS them (they are taken when the payment arrives).
      const stockLines = priced.lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
      }));
      if (input.paymentMethod === "COD")
        await decrementStock({ lines: stockLines, orderId: order.id }, { tx, now });
      else
        await reserveStock(
          { lines: stockLines, orderId: order.id, ttlSeconds: holdSeconds },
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
      // A card order is confirmed by email when it is PAID, not when it is placed (`applyGatewayEvent`); a transfer gets
      // the instructions now and its confirmation when staff have seen the money.
      const base = getEnv().APP_URL.replace(/\/+$/, "");
      const emailId =
        input.paymentMethod === "CARD"
          ? null
          : input.paymentMethod === "TRANSFER"
            ? await enqueueEmail(
                {
                  template: "transfer-waiting",
                  to: user.email,
                  locale: input.locale,
                  payload: {
                    number: order.number,
                    orderUrl: `${base}/${input.locale}/account/orders/${order.id}`,
                    total: money.total,
                    note: transferNote(payments, input.locale),
                    payBefore: formatDateTime(
                      new Date(now.getTime() + holdSeconds * 1000),
                      input.locale,
                    ),
                  },
                },
                { db: tx, now },
              )
            : address &&
              quote &&
              (await enqueueEmail(
                {
                  template: "order-placed",
                  to: user.email,
                  locale: input.locale,
                  payload: {
                    number: order.number,
                    orderUrl: `${base}/${input.locale}/checkout/confirmation/${order.id}`,
                    lines: lines.map((l) => ({
                      title: columnIn(l, "title", input.locale),
                      quantity: l.quantity,
                      lineTotal: l.lineSubtotal,
                    })),
                    subtotal: money.subtotal,
                    discount: money.promoDiscount,
                    shippingFee: quote.fee,
                    shippingWaived: quote.waived,
                    total: money.total,
                    paymentMethod: "COD",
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
              ));

      if (cartLines.length === wholeCart.length) await cartRepo.clearItems(cartId, now, tx);
      else for (const l of cartLines) await cartRepo.deleteItem(cartId, l.productId, now, tx);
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
      await noteRefusedOrder(error);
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
 * The shopper cancels their own order while it is still PENDING. In one transaction: lock the order
 * (the owner's only), check the state machine, give back what the order held, record the event. Idempotent: cancelling
 * a cancelled order changes nothing. Another person's order id, or an unknown one, is NOT_FOUND (no IDOR).
 *  - COD: the units taken at placement go back (`CANCEL_RESTOCK`, per component).
 *  - Card, not yet paid: only the HELD stock is released (nothing was taken), the order becomes ABANDONED, and any open
 *    gateway attempt stops being payable on our side. A payment that still arrives is caught by the callback handler
 *    and owed back (`paid_after_close`).
 *  - Card, paid: the units go back, the order becomes REFUND_DUE and the email says the money will be sent back.
 */
export async function cancelOrderByCustomer(
  userId: string,
  orderId: string,
  deps: Deps = {},
): Promise<CancelResult> {
  await enforceLimit(policies.orderCancelUser, userId);
  const now = clock(deps);
  const result = await getDb().$transaction(async (tx) => {
    const order = await repo.lockOrderOfUser(tx, orderId, userId);
    if (!order) throw new AppError("NOT_FOUND", "Order not found");
    if (order.status === "CANCELLED")
      return { status: "already_cancelled", emailId: null } as const;
    if (
      !customerCanCancel(order.status, order.paymentStatus) ||
      !nextStatuses(order.status, order.digital).includes("CANCELLED")
    )
      throw new AppError("CONFLICT", "This order can no longer be cancelled", {
        details: { issue: "not_cancellable" },
      });
    const emailId = await closeOrder(tx, order, now, { by: "customer", actorId: userId });
    logger.info("order_cancelled", { orderId, by: "customer" });
    return { status: "cancelled", emailId } as const;
  }, TX_OPTIONS);
  // Best effort after the commit; the outbox job retries anything this misses.
  if (result.status === "cancelled" && result.emailId) dispatchAfterResponse([result.emailId]);
  return { status: result.status };
}

/**
 * Closes a PENDING order the caller has already locked and checked: gives back what it held (stock taken by COD,
 * stock merely held by an unpaid card order), gives the promo use back, cancels it, records the event. Shared by the
 * shopper's cancel, the expiry sweep and (later) staff.
 */
async function closeOrder(
  tx: Parameters<typeof releasePromo>[0],
  order: repo.LockedOrder,
  now: Date,
  how: {
    by: "customer" | "system" | "staff";
    actorId: string | null;
    note?: string;
    /** No email: a fake order has nobody to tell (ADR 0063). */
    silent?: boolean;
  },
): Promise<string | null> {
  const unpaid = order.paymentStatus === "AWAITING";
  await giveBackStockAndPromo(tx, order.id, now, { stockTaken: !unpaid });
  if (unpaid) await paymentRepo.expireOpenAttempts(tx, order.id, null, now);
  // Money already taken is owed back from this moment (ADR 0044).
  const refundDue = order.paymentStatus === "PAID";
  await repo.markCancelled(
    tx,
    order.id,
    now,
    unpaid ? "ABANDONED" : refundDue ? "REFUND_DUE" : undefined,
  );
  await repo.insertStatusEvent(
    tx,
    {
      orderId: order.id,
      from: order.status,
      to: "CANCELLED",
      actorId: how.actorId,
      note: how.note ?? how.by,
    },
    now,
  );
  if (how.silent) return null;
  return queueCancellationNotice(
    tx,
    order.id,
    how.by === "customer" ? "customer" : how.by === "staff" ? "store" : "unpaid",
    now,
    refundDue,
  );
}

/**
 * Staff cancel an order that has not left the shop (pending, confirmed or packed). The same closing steps as a shopper's
 * own cancel, so stock, promo use and any money owed are handled once, in one place. The caller audits it in `tx`.
 */
export async function cancelLockedOrderByStaff(
  tx: Parameters<typeof releasePromo>[0],
  order: repo.LockedOrder,
  actorId: string | null,
  now: Date,
  options: { silent?: boolean } = {},
): Promise<string | null> {
  if (!nextStatuses(order.status, order.digital).includes("CANCELLED"))
    throw new AppError("CONFLICT", "This order can no longer be cancelled", {
      details: { issue: "not_cancellable" },
    });
  return closeOrder(tx, order, now, { by: "staff", actorId, silent: options.silent });
}

/**
 * The "order cancelled" email (ADR 0041; refunds, ADR 0044), queued in the SAME transaction that closes the order, so it exists if and
 * only if the cancellation committed. It goes to the address the order was placed with, in the order's language, and
 * carries only the number, the reason and the link: no money figure and no address.
 */
export async function queueCancellationNotice(
  tx: Parameters<typeof releasePromo>[0],
  orderId: string,
  reason: "customer" | "unpaid" | "unavailable" | "late_payment" | "store",
  now: Date,
  refundDue = false,
): Promise<string | null> {
  const o = await repo.findOrderById(orderId, tx);
  if (!o) return null;
  const locale = localeOr(o.locale);
  return enqueueEmail(
    {
      template: "order-cancelled",
      to: o.customerEmail,
      locale,
      payload: {
        number: o.number,
        orderUrl: `${getEnv().APP_URL.replace(/\/+$/, "")}/${locale}/account/orders/${o.id}`,
        reason,
        paymentMethod: o.paymentMethod,
        ...(refundDue ? { refundDue } : {}),
      },
    },
    { db: tx, now },
  );
}

/**
 * Shared by every way an order closes: units back per component (ONLY when the order had taken them), held stock
 * released, the promo use given back.
 */
export async function giveBackStockAndPromo(
  tx: Parameters<typeof releasePromo>[0],
  orderId: string,
  now: Date,
  opts: { stockTaken: boolean },
): Promise<void> {
  if (opts.stockTaken) {
    const parts = await repo.partsOfOrder(tx, orderId);
    const entries = restockEntries(parts);
    const unlinked = parts.filter((p) => p.productId === null).length;
    if (unlinked > 0) logger.warn("order_restock_unlinked_parts", { orderId, unlinked });
    if (entries.length > 0)
      await restockUnits(entries, { reason: "CANCEL_RESTOCK", orderId }, { tx, now });
    // Gift cards: the codes the order was given and nobody saw are free again, exactly as many as the units above.
    await releaseOfOrder(tx, orderId, now);
  }
  await releaseReservations(orderId, { tx, now });
  await releasePromo(tx, orderId, { now: () => now });
}

/**
 * The expiry sweep (job `expire-unpaid-card-orders`): closes card orders that were never paid, once the payment window
 * AND a grace period for payments in flight have passed, and transfers that did not arrive in the hours allowed. Idempotent; each order is its own transaction, so one
 * failure never blocks the rest. Returns how many were closed.
 */
export async function expireUnpaidCardOrders(
  deps: Deps = {},
  limit = 100,
  only: { userId?: string; number?: number } = {},
): Promise<number> {
  const now = clock(deps);
  const ids = await repo.listStaleAwaitingOrderIds(sweepCutoff(now), now, limit, only);
  let closed = 0;
  for (const id of ids) {
    try {
      const done = await getDb().$transaction(async (tx) => {
        const order = await repo.lockOrderById(tx, id);
        // Re-checked under the lock: a payment may have landed, or the shopper cancelled, since the list was read.
        if (!order || order.status !== "PENDING" || order.paymentStatus !== "AWAITING")
          return { closed: false, emailId: null } as const;
        const emailId = await closeOrder(tx, order, now, {
          by: "system",
          actorId: null,
          note: "payment_expired",
        });
        return { closed: true, emailId } as const;
      }, TX_OPTIONS);
      if (done.emailId) dispatchAfterResponse([done.emailId]);
      if (done.closed) {
        closed += 1;
        logger.info("order_closed_unpaid", { orderId: id });
      }
    } catch (error) {
      logger.error("order_expiry_failed", { orderId: id, error });
    }
  }
  return closed;
}

// --- Reading -----------------------------------------------------------------------------------------------------

export type OrderSummary = {
  id: string;
  number: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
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
export async function listMyOrders(userId: string, page = 1, deps: Deps = {}): Promise<OrderPage> {
  // Never show an order as waiting when its time is up, however late the jobs are.
  await expireUnpaidCardOrders(deps, 20, { userId });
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
      paymentStatus: r.paymentStatus,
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
export async function getMyOrder(userId: string, orderId: string, deps: Deps = {}) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId))
    throw new AppError("NOT_FOUND", "Order not found");
  await expireUnpaidCardOrders(deps, 20, { userId });
  const order = await repo.findOrderOfUser(userId, orderId);
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  return order;
}
