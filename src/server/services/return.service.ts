import type { Locale } from "@/i18n/locales";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { policies } from "@/domain/rate-limit";
import {
  isOpenReturn,
  openReasons,
  planReturn,
  withinWindow,
  RETURN_NOTE_MAX,
  type ReturnReason,
  type Selection,
} from "@/domain/returns";
import { getDb } from "@/server/db";
import * as orderRepo from "@/server/repositories/order.repository";
import * as repo from "@/server/repositories/return.repository";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { enqueueEmail } from "@/server/services/email.service";
import { enforceLimit } from "@/server/services/enforce-limit";
import { balanceOf, returnableLines } from "@/server/services/return-ledger";

/**
 * Returns as the shopper uses them (ADR 0044). Owner-only: another person's order or return is NOT_FOUND like an
 * unknown one. Quantities, amounts and the window are all decided under the order's row lock, so two tabs cannot return
 * the same unit twice.
 */
type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const notFound = () => new AppError("NOT_FOUND", "Order not found");
const conflict = (issue: string) =>
  new AppError("CONFLICT", "The return could not be requested", { details: { issue } });

/** What the order page and the return form show. */
export async function getReturnView(userId: string, orderId: string, deps: Deps = {}) {
  if (!UUID.test(orderId)) throw notFound();
  const ledger = await repo.loadLedger(orderId);
  if (!ledger || ledger.order.userId !== userId) throw notFound();
  const lines = returnableLines(ledger);
  const anyLeft = lines.some((l) => l.parts.some((p) => p.takenQuantity < p.quantity));
  const reasons =
    ledger.order.status === "DELIVERED" &&
    // A code that was delivered cannot be given back; a code that does not work is reported instead (ADR 0059).
    !ledger.order.digital &&
    ledger.deliveredAt &&
    anyLeft
      ? openReasons(ledger.deliveredAt, clock(deps))
      : [];
  return { ledger, lines, reasons, balance: balanceOf(ledger) };
}

export type RequestReturnInput = {
  userId: string;
  orderId: string;
  reason: ReturnReason;
  note: string | null;
  selection: readonly Selection[];
  /** A fresh random value per form; a double click with the same key is ONE request. */
  idempotencyKey: string;
  locale: Locale;
};

export async function requestReturn(
  input: RequestReturnInput,
  deps: Deps = {},
): Promise<{ returnId: string; number: number; created: boolean }> {
  if (input.idempotencyKey.length < 8 || input.idempotencyKey.length > 80)
    throw new AppError("VALIDATION_FAILED", "Invalid idempotency key");
  if (!UUID.test(input.orderId)) throw notFound();
  await enforceLimit(policies.returnRequestUser, input.userId);
  const now = clock(deps);
  const note = input.note?.trim().slice(0, RETURN_NOTE_MAX) || null;

  const result = await getDb().$transaction(async (tx) => {
    if (!(await orderRepo.lockOrderOfUser(tx, input.orderId, input.userId))) throw notFound();
    const ledger = await repo.loadLedger(input.orderId, tx);
    if (!ledger) throw notFound();
    const earlier = ledger.returns.find((r) => r.idempotencyKey === input.idempotencyKey);
    if (earlier)
      return { returnId: earlier.id, number: earlier.number, created: false, emailId: null };

    if (ledger.order.digital) throw conflict("not_returnable");
    if (ledger.order.status !== "DELIVERED" || !ledger.deliveredAt) throw conflict("not_delivered");
    if (!withinWindow(ledger.deliveredAt, input.reason, now)) throw conflict("window_closed");
    const plan = planReturn({
      reason: input.reason,
      lines: returnableLines(ledger),
      selection: input.selection,
      shippingFee: ledger.order.shippingFee,
    });
    if (!plan.ok) throw conflict(plan.issue);

    const request = await repo.insertReturn(
      tx,
      {
        orderId: input.orderId,
        userId: input.userId,
        reason: input.reason,
        note,
        itemsRefund: plan.itemsRefund,
        shippingRefund: plan.shippingRefund,
        idempotencyKey: input.idempotencyKey,
        items: plan.items,
      },
      now,
    );
    const emailId = await enqueueEmail(
      {
        template: "return-update",
        to: ledger.order.customerEmail,
        locale: input.locale,
        payload: {
          status: "requested",
          orderNumber: ledger.order.number,
          returnNumber: request.number,
          orderUrl: orderUrl(input.locale, input.orderId),
        },
      },
      { db: tx, now },
    );
    return { returnId: request.id, number: request.number, created: true, emailId };
  }, TX_OPTIONS);

  if (result.emailId) dispatchAfterResponse([result.emailId]);
  if (result.created) logger.info("return_requested", { orderId: input.orderId });
  return { returnId: result.returnId, number: result.number, created: result.created };
}

export async function cancelReturn(
  userId: string,
  returnId: string,
  deps: Deps = {},
): Promise<{ status: "cancelled" | "already_cancelled" }> {
  if (!UUID.test(returnId)) throw notFound();
  await enforceLimit(policies.returnCancelUser, userId);
  const now = clock(deps);
  const found = await repo.findReturnOfUser(userId, returnId);
  if (!found) throw notFound();
  return getDb().$transaction(async (tx) => {
    if (!(await orderRepo.lockOrderOfUser(tx, found.orderId, userId))) throw notFound();
    const ledger = await repo.loadLedger(found.orderId, tx);
    const request = ledger?.returns.find((r) => r.id === returnId);
    if (!request) throw notFound();
    if (request.status === "CANCELLED") return { status: "already_cancelled" } as const;
    if (!isOpenReturn(request.status)) throw conflict("not_cancellable");
    await repo.updateReturn(tx, returnId, { status: "CANCELLED" }, now);
    logger.info("return_cancelled", { orderId: found.orderId });
    return { status: "cancelled" } as const;
  }, TX_OPTIONS);
}

export const orderUrl = (locale: string, orderId: string): string =>
  `${getEnv().APP_URL.replace(/\/+$/, "")}/${locale}/account/orders/${orderId}`;
