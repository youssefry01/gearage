import { localeOr, locales } from "@/i18n/locales";
import { columnIn } from "@/i18n/text";
import { z } from "zod";
import { deliveryOf } from "@/domain/delivery-address";
import {
  decideCallback,
  orderAwaitsPayment,
  PAYMENT_MIN_SESSION_SECONDS,
  sessionSeconds,
  type Decision,
  type GatewayEvent,
  type PaymentProviderName,
} from "@/domain/payment";
import { policies } from "@/domain/rate-limit";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import { getPaymentProvider } from "@/server/payments";
import * as repo from "@/server/repositories/order.repository";
import * as paymentRepo from "@/server/repositories/payment.repository";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enqueueEmail } from "@/server/services/email.service";
import { enforceLimit } from "@/server/services/enforce-limit";
import { fulfilGiftCards } from "@/server/services/gift-code.service";
import {
  convertReservations,
  decrementStock,
  releaseReservations,
} from "@/server/services/inventory.service";
import { applyGatewayRefund } from "@/server/services/refund.service";
import { giveBackStockAndPromo, queueCancellationNotice } from "@/server/services/order.service";

/**
 * Card payments (ADR 0036).
 *
 *  - `startCardPayment`: the shopper pays an order that is waiting. Creates an attempt row, asks the gateway for a hosted
 *    payment page, stores the gateway's id. The shopper's browser is then sent to the page. NO card data touches us.
 *  - `applyGatewayEvent`: the ONLY place an order becomes paid. It receives an event that an adapter already proved came
 *    from the gateway (signature checked), and it is idempotent: the same callback twice changes nothing.
 *
 * LOCK ORDER (same rule as ADR 0033): order row -> inventory rows (ascending product id) -> reservation rows -> promo row.
 * A gateway callback and a shopper's cancel both start by locking the order, so they cannot interleave: whichever commits
 * second sees the other's result (a payment after a cancel is owed back; a cancel after a payment is refused).
 *
 * NEVER TRUSTED: the browser's return from the gateway (the page re-reads the order), and any amount the gateway reports
 * that differs from what we asked for.
 */

type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

const conflict = (issue: string) =>
  new AppError("CONFLICT", "The payment could not be started", { details: { issue } });

export type StartedPayment = { paymentId: string; redirectUrl: string };

export async function startCardPayment(
  userId: string,
  orderId: string,
  deps: Deps = {},
): Promise<StartedPayment> {
  const provider = getPaymentProvider();
  if (!provider) throw new AppError("UNAVAILABLE", "Card payment is not available");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId))
    throw new AppError("NOT_FOUND", "Order not found");
  await enforceLimit(policies.paymentStartUser, userId);
  const now = clock(deps);

  const order = await repo.findOrderForPayment(userId, orderId);
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  if (!orderAwaitsPayment(order) || order.paymentMethod !== "CARD") throw conflict("not_payable");
  const seconds = sessionSeconds(order.placedAt, now);
  // The stock hold is what makes paying safe: without it the units may already belong to someone else.
  if (
    seconds < PAYMENT_MIN_SESSION_SECONDS ||
    (await paymentRepo.activeReservationCount(getDb(), order.id, now)) === 0
  )
    throw conflict("payment_window_closed");

  const attempt = await getDb().$transaction(
    (tx) =>
      paymentRepo.insertPayment(
        tx,
        {
          orderId: order.id,
          provider: provider.name,
          amount: order.total,
          expiresAt: new Date(now.getTime() + seconds * 1000),
        },
        now,
      ),
    TX_OPTIONS,
  );

  const base = getEnv().APP_URL.replace(/\/+$/, "");
  try {
    // Outside any transaction: a slow gateway must never hold a database lock.
    const session = await provider.createSession({
      paymentId: attempt.id,
      orderNumber: order.number,
      amount: order.total,
      locale: localeOr(order.locale),
      expiresInSeconds: seconds,
      customer: {
        name: order.customerName,
        email: order.customerEmail,
        phone: order.customerPhone,
      },
      returnUrl: `${base}/${order.locale}/checkout/payment-return/${order.id}`,
      notifyUrl: `${base}/api/webhooks/payments/${provider.name}`,
    });
    await paymentRepo.setProviderRef(getDb(), attempt.id, session.providerRef, now);
    logger.info("payment_started", {
      orderId: order.id,
      paymentId: attempt.id,
      provider: provider.name,
    });
    return { paymentId: attempt.id, redirectUrl: session.redirectUrl };
  } catch (error) {
    // The attempt never opened, so it must not look alive. The order keeps waiting: the shopper can try again.
    await paymentRepo.markAttempt(getDb(), attempt.id, "EXPIRED", now).catch(() => undefined);
    throw error;
  }
}

export type GatewayResult = {
  /** What the handler did (stored on the event): `applied`, `duplicate`, `amount_mismatch`, `paid_after_close`... */
  outcome: string;
};

/**
 * Applies ONE verified gateway event. Safe to call twice with the same event (gateways retry): the second call finds the
 * recorded event under the order lock and returns `duplicate` without touching anything. Throws only for real failures
 * (database down), which the route turns into a 5xx so the gateway retries later.
 */
export async function applyGatewayEvent(
  event: GatewayEvent,
  deps: Deps = {},
): Promise<GatewayResult> {
  const now = clock(deps);
  const known = await paymentRepo.findPaymentByRef(event.provider, event.providerRef);

  if (!known) {
    // A signed message about a gateway order we never created (a shared sandbox account, a stale test). Recorded once,
    // acted on never.
    await getDb().$transaction(async (tx) => {
      await paymentRepo.insertEvent(
        tx,
        {
          paymentId: null,
          provider: event.provider,
          eventId: event.eventId,
          kind: event.kind,
          outcome: "unknown_payment",
          amount: event.amount,
        },
        now,
      );
    }, TX_OPTIONS);
    logger.warn("payment_event_unknown_payment", { provider: event.provider, kind: event.kind });
    return { outcome: "unknown_payment" };
  }
  if (event.merchantReference !== null && event.merchantReference !== known.id)
    // Paymob does not sign this field, so it is only a hint; the stored gateway order id is what we trust.
    logger.warn("payment_reference_mismatch", { paymentId: known.id });

  const emailIds: string[] = [];
  const result = await getDb().$transaction(async (tx): Promise<GatewayResult> => {
    // Serialise with the shopper's cancel, the expiry sweep and any other callback for this order.
    const order = await repo.lockOrderById(tx, known.orderId);
    if (!order) throw new AppError("INTERNAL", "Payment without an order");
    if (await paymentRepo.eventExists(tx, event.provider, event.eventId))
      return { outcome: "duplicate" };
    const payment = await paymentRepo.readPayment(tx, known.id);
    if (!payment) throw new AppError("INTERNAL", "Payment vanished");

    const decision = decideCallback({
      event,
      payment: { status: payment.status, amount: payment.amount, currency: payment.currency },
      order,
      reservationAlive: (await paymentRepo.activeReservationCount(tx, order.id, now)) > 0,
    });
    const outcome = await execute(tx, decision, {
      event,
      paymentId: payment.id,
      paid: payment.amount,
      transactionId: payment.transactionId ?? event.transactionId,
      orderId: order.id,
      now,
      emailIds,
    });
    const inserted = await paymentRepo.insertEvent(
      tx,
      {
        paymentId: payment.id,
        provider: event.provider,
        eventId: event.eventId,
        kind: event.kind,
        outcome,
        amount: event.refundedTotal ?? event.amount,
      },
      now,
    );
    // Cannot happen under the order lock; if it ever does, undo everything and let the retry find the event.
    if (!inserted) throw new AppError("CONFLICT", "Event recorded concurrently");
    return { outcome };
  }, TX_OPTIONS);

  // Best effort after the commit; the outbox job retries anything this misses.
  if (emailIds.length > 0) dispatchAfterResponse(emailIds);
  logger.info("payment_event_handled", {
    provider: event.provider,
    kind: event.kind,
    outcome: result.outcome,
  });
  return result;
}

type Ctx = {
  event: GatewayEvent;
  paymentId: string;
  paid: number;
  transactionId: string;
  orderId: string;
  now: Date;
  emailIds: string[];
};

type TxClient = Parameters<typeof paymentRepo.markAttemptSucceeded>[0];

/** Carries out a decision; returns the outcome to record (it can differ from the decision's when stock cannot be secured). */
async function execute(tx: TxClient, decision: Decision, ctx: Ctx): Promise<string> {
  const { event, paymentId, orderId, now } = ctx;
  switch (decision.action) {
    case "record":
      return decision.outcome;

    case "refund": {
      const done = await applyGatewayRefund(tx, {
        event,
        orderId,
        transactionId: ctx.transactionId,
        paid: ctx.paid,
        now,
      });
      if (done.emailId) ctx.emailIds.push(done.emailId);
      return done.outcome;
    }

    case "mark_failed":
      await paymentRepo.markAttempt(tx, paymentId, "FAILED", now);
      return decision.outcome;

    case "reject":
      // Money moved (or was claimed) that does not match what we asked for. Never mark paid; keep the evidence.
      logger.error("payment_rejected", {
        outcome: decision.outcome,
        paymentId,
        orderId,
        provider: event.provider,
      });
      return decision.outcome;

    case "mark_attempt_paid_only":
      await paymentRepo.markAttemptSucceeded(tx, paymentId, event.transactionId, now);
      logger.error("payment_double_charge", { paymentId, orderId, provider: event.provider });
      return decision.outcome;

    case "refund_due":
      await paymentRepo.markAttemptSucceeded(tx, paymentId, event.transactionId, now);
      await repo.setOrderPaymentStatus(tx, orderId, "REFUND_DUE", now);
      logger.error("payment_refund_due", { paymentId, orderId, reason: decision.outcome });
      {
        const emailId = await queueCancellationNotice(tx, orderId, "late_payment", now, true);
        if (emailId) ctx.emailIds.push(emailId);
      }
      return decision.outcome;

    case "pay_order": {
      const secured = await secureStock(tx, orderId, decision.stock, now);
      if (!secured) return closeUnfulfillable(tx, ctx);
      await paymentRepo.markAttemptSucceeded(tx, paymentId, event.transactionId, now);
      // Any other open attempt on this order can no longer be paid (the order is paid).
      await paymentRepo.expireOpenAttempts(tx, orderId, paymentId, now);
      ctx.emailIds.push(...(await completePaidOrder(tx, orderId, now)));
      return decision.outcome;
    }
  }
}

/**
 * The money is here and the units are taken: the order is paid. Goods get their confirmation email; gift cards get their
 * codes and are delivered (ADR 0059). Returns the emails it queued. Also used when staff confirm a transfer.
 */
export async function completePaidOrder(
  tx: TxClient,
  orderId: string,
  now: Date,
): Promise<string[]> {
  await repo.setOrderPaymentStatus(tx, orderId, "PAID", now);
  if ((await repo.lockOrderById(tx, orderId))?.digital) return fulfilGiftCards(tx, orderId, now);
  const emailId = await queueConfirmation(tx, orderId, now);
  return emailId ? [emailId] : [];
}

/** Takes the units for a paid order. `false` when they cannot be had (sold to someone else after the hold lapsed). */
export async function secureStock(
  tx: TxClient,
  orderId: string,
  mode: "convert_reservation" | "reacquire",
  now: Date,
): Promise<boolean> {
  if (mode === "convert_reservation") {
    const converted = await convertReservations(orderId, { tx, now });
    if (converted.status === "CONVERTED" || converted.status === "ALREADY_CONVERTED") return true;
    if (converted.status === "UNFULFILLABLE") return false;
    // NOT_ACTIVE: the hold was released or expired between the check and the lock; take the units afresh.
  }
  const parts = await repo.partsOfOrder(tx, orderId);
  if (parts.length === 0 || parts.some((p) => p.productId === null)) return false; // a part's product was removed
  try {
    await decrementStock(
      {
        lines: parts.map((p) => ({ productId: p.productId as string, quantity: p.quantity })),
        orderId,
      },
      { tx, now },
    );
  } catch (error) {
    if (
      error instanceof AppError &&
      (error.details as { code?: string } | undefined)?.code === "INSUFFICIENT_STOCK"
    )
      return false;
    throw error;
  }
  // Whatever is left of the old hold (an ACTIVE row that had expired) must not count against anyone.
  await releaseReservations(orderId, { tx, now });
  return true;
}

/** Paid, but the stock is gone: the order is cancelled, the promo use returned, and the money is owed back (REFUND_DUE). */
async function closeUnfulfillable(tx: TxClient, ctx: Ctx): Promise<string> {
  const { event, paymentId, orderId, now } = ctx;
  await paymentRepo.markAttemptSucceeded(tx, paymentId, event.transactionId, now);
  await paymentRepo.expireOpenAttempts(tx, orderId, paymentId, now);
  await giveBackStockAndPromo(tx, orderId, now, { stockTaken: false });
  await repo.markCancelled(tx, orderId, now, "REFUND_DUE");
  await repo.insertStatusEvent(
    tx,
    { orderId, from: "PENDING", to: "CANCELLED", actorId: null, note: "paid_unfulfillable" },
    now,
  );
  const emailId = await queueCancellationNotice(tx, orderId, "unavailable", now, true);
  if (emailId) ctx.emailIds.push(emailId);
  logger.error("payment_paid_unfulfillable", { paymentId, orderId });
  return "paid_unfulfillable";
}

const orderLocale = z.enum(locales);

/** The "order placed" email for a card order, built from what the order stored (never from the live catalog). */
async function queueConfirmation(tx: TxClient, orderId: string, now: Date): Promise<string | null> {
  const o = await repo.findOrderById(orderId, tx);
  const to = o && deliveryOf(o);
  if (!o || !to) return null;
  const locale = orderLocale.catch("en").parse(o.locale);
  return enqueueEmail(
    {
      template: "order-placed",
      to: o.customerEmail,
      locale,
      payload: {
        number: o.number,
        orderUrl: `${getEnv().APP_URL.replace(/\/+$/, "")}/${locale}/checkout/confirmation/${o.id}`,
        lines: o.items.map((l) => ({
          title: columnIn(l, "title", locale),
          quantity: l.quantity,
          lineTotal: l.lineSubtotal,
        })),
        subtotal: o.subtotal,
        discount: o.promoDiscount,
        shippingFee: o.shippingFee,
        shippingWaived: o.shippingWaived,
        total: o.total,
        paymentMethod: o.paymentMethod,
        recipient: to.name,
        address: {
          governorate: to.governorate,
          city: to.city,
          area: to.area,
          street: to.street,
          building: to.building,
          floor: to.floor,
          apartment: to.apartment,
          landmark: to.landmark,
        },
        etaMinDays: to.etaMinDays,
        etaMaxDays: to.etaMaxDays,
      },
    },
    { db: tx, now },
  );
}

export type { PaymentProviderName };
