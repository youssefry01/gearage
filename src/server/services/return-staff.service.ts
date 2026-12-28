import { z } from "zod";
import { formatPrice } from "@/domain/money";
import { isFullyRefunded } from "@/domain/refund";
import { canTransition, restockEntries } from "@/domain/order";
import { restocksByDefault, type ReturnStatus } from "@/domain/returns";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as orderRepo from "@/server/repositories/order.repository";
import * as repo from "@/server/repositories/return.repository";
import { enqueueEmail } from "@/server/services/email.service";
import { restockUnits } from "@/server/services/inventory.service";
import { ensureDocuments } from "@/server/services/invoice.service";
import { balanceOf, refundFacts } from "@/server/services/return-ledger";
import { orderUrl } from "@/server/services/return.service";

/**
 * What staff do with returns and refunds until the admin screens exist (M9): called only by `scripts/ops.ts`, never by a
 * route or a Server Action (a structure test enforces it). Every function returns the ids of the emails it queued; the
 * script sends them, because it has no response to send them after.
 */
type Deps = { now?: () => Date };
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

export class StaffError extends AppError {
  constructor(message: string) {
    super("CONFLICT", message);
  }
}

const localeOf = (value: string): "en" | "ar" => (value === "ar" ? "ar" : "en");

/** Locks the order and reads it, in that order, so nothing moves while staff act. */
async function lockedLedger(tx: Parameters<typeof orderRepo.lockOrderById>[0], orderId: string) {
  if (!(await orderRepo.lockOrderById(tx, orderId))) throw new StaffError("No such order.");
  const ledger = await repo.loadLedger(orderId, tx);
  if (!ledger) throw new StaffError("No such order.");
  return ledger;
}

async function orderIdOfReturn(returnNumber: number): Promise<string> {
  const found = await repo.findReturnByNumber(returnNumber);
  if (!found) throw new StaffError(`No return number ${returnNumber}.`);
  return found.orderId;
}

export const listReturns = (statuses: readonly ReturnStatus[]) => repo.listReturns(statuses);

export async function decideReturn(
  returnNumber: number,
  decision: "approve" | "reject",
  staffNote: string | null = null,
  deps: Deps = {},
): Promise<{ emailIds: string[] }> {
  const now = clock(deps);
  const note = z
    .string()
    .max(300)
    .nullable()
    .parse(staffNote?.trim() || null);
  if (decision === "reject" && !note)
    throw new StaffError("A rejection needs --note: the customer is told why.");
  const orderId = await orderIdOfReturn(returnNumber);
  return getDb().$transaction(async (tx) => {
    const ledger = await lockedLedger(tx, orderId);
    const request = ledger.returns.find((r) => r.number === returnNumber);
    if (!request) throw new StaffError(`No return number ${returnNumber}.`);
    if (request.status !== "REQUESTED")
      throw new StaffError(`Return ${returnNumber} is ${request.status}, not REQUESTED.`);
    const approved = decision === "approve";
    await repo.updateReturn(
      tx,
      request.id,
      { status: approved ? "APPROVED" : "REJECTED", staffNote: note, decidedAt: now },
      now,
    );
    const locale = localeOf(ledger.order.locale);
    const emailId = await enqueueEmail(
      {
        template: "return-update",
        to: ledger.order.customerEmail,
        locale,
        payload: {
          status: approved ? "approved" : "rejected",
          orderNumber: ledger.order.number,
          returnNumber,
          orderUrl: orderUrl(locale, orderId),
          ...(note ? { note } : {}),
        },
      },
      { db: tx, now },
    );
    logger.info("return_decided", { orderId, decision });
    return { emailIds: [emailId] };
  }, TX_OPTIONS);
}

/** The goods are in the shop. Money is owed from this moment; units go back on the shelf unless faulty. */
export async function receiveReturn(
  returnNumber: number,
  options: { restock?: boolean } = {},
  deps: Deps = {},
): Promise<{ emailIds: string[]; restocked: boolean; owed: number }> {
  const now = clock(deps);
  const orderId = await orderIdOfReturn(returnNumber);
  return getDb().$transaction(async (tx) => {
    const ledger = await lockedLedger(tx, orderId);
    const request = ledger.returns.find((r) => r.number === returnNumber);
    if (!request) throw new StaffError(`No return number ${returnNumber}.`);
    if (request.status !== "APPROVED")
      throw new StaffError(`Return ${returnNumber} is ${request.status}, not APPROVED.`);
    const restock = options.restock ?? restocksByDefault(request.reason);
    if (restock) {
      const parts = new Map(ledger.items.flatMap((i) => i.components).map((c) => [c.id, c]));
      const entries = restockEntries(
        request.items.map((i) => ({
          productId: parts.get(i.componentId)?.productId ?? null,
          quantity: i.quantity,
        })),
      );
      if (entries.length > 0)
        await restockUnits(entries, { reason: "RETURN_RESTOCK", orderId }, { tx, now });
    }
    await repo.updateReturn(
      tx,
      request.id,
      { status: "RECEIVED", restocked: restock, receivedAt: now },
      now,
    );

    const after = await repo.loadLedger(orderId, tx);
    if (!after) throw new StaffError("No such order.");
    // Every unit of the order is back: the order itself is returned.
    const back = new Map<string, number>();
    for (const r of after.returns.filter((x) => x.status === "RECEIVED"))
      for (const i of r.items) back.set(i.componentId, (back.get(i.componentId) ?? 0) + i.quantity);
    const all = after.items
      .flatMap((i) => i.components)
      .every((c) => (back.get(c.id) ?? 0) >= c.quantity);
    if (all && canTransition(after.order.status, "RETURNED")) {
      await orderRepo.setOrderStatus(tx, orderId, "RETURNED", now);
      await orderRepo.insertStatusEvent(
        tx,
        {
          orderId,
          from: after.order.status,
          to: "RETURNED",
          actorId: null,
          note: "return_received",
        },
        now,
      );
    }
    // The invoice if an older order lacks it, and the credit note for these goods.
    await ensureDocuments(tx, orderId, now);
    const locale = localeOf(ledger.order.locale);
    const emailId = await enqueueEmail(
      {
        template: "return-update",
        to: ledger.order.customerEmail,
        locale,
        payload: {
          status: "received",
          orderNumber: ledger.order.number,
          returnNumber,
          orderUrl: orderUrl(locale, orderId),
        },
      },
      { db: tx, now },
    );
    const final = await repo.loadLedger(orderId, tx);
    logger.info("return_received", { orderId, restock });
    return { emailIds: [emailId], restocked: restock, owed: final ? balanceOf(final).owed : 0 };
  }, TX_OPTIONS);
}

const refundInput = z.object({
  orderNumber: z.number().int().positive(),
  returnNumber: z.number().int().positive().nullable(),
  amount: z.number().int().positive(),
  method: z.enum(["CARD_REVERSAL", "BANK_TRANSFER", "MOBILE_WALLET", "CASH"]),
  reference: z
    .string()
    .trim()
    .min(1)
    .max(100)
    // A reference, never an account, card or phone number.
    .refine((v) => !/\d{11,}/.test(v.replace(/[\s-]/g, "")), {
      message: "That looks like an account or card number. Record the transfer's reference only.",
    }),
});

export type RecordRefundInput = z.input<typeof refundInput>;

/**
 * Records money that has ALREADY been sent back. Never more than is owed. The same reference twice on one order is one
 * refund, so re-running a command is safe.
 */
export async function recordRefund(
  raw: RecordRefundInput,
  deps: Deps = {},
): Promise<{ emailIds: string[]; owed: number; status: "recorded" | "already_recorded" }> {
  const now = clock(deps);
  const input = refundInput.parse(raw);
  const orderId = await repo.findOrderIdByNumber(input.orderNumber);
  if (!orderId) throw new StaffError(`No order number ${input.orderNumber}.`);
  return getDb().$transaction(async (tx) => {
    const ledger = await lockedLedger(tx, orderId);
    const same = ledger.refunds.find((r) => r.reference === input.reference);
    if (same) {
      if (same.amount !== input.amount)
        throw new StaffError("That reference is already recorded with a different amount.");
      return { emailIds: [], owed: balanceOf(ledger).owed, status: "already_recorded" as const };
    }
    const balance = balanceOf(ledger);
    if (input.amount > balance.owed)
      throw new StaffError(`Only ${formatPrice(balance.owed, "en")} is owed on this order.`);

    let returnId: string | null = null;
    if (input.returnNumber !== null) {
      const request = ledger.returns.find((r) => r.number === input.returnNumber);
      if (!request || request.status !== "RECEIVED")
        throw new StaffError("That return is not a received return of this order.");
      const already = ledger.refunds
        .filter((r) => r.returnId === request.id)
        .reduce((n, r) => n + r.amount, 0);
      if (input.amount > request.itemsRefund + request.shippingRefund - already)
        throw new StaffError("That is more than this return is owed.");
      returnId = request.id;
    }
    await repo.insertRefund(tx, {
      orderId,
      returnId,
      amount: input.amount,
      method: input.method,
      reference: input.reference,
      createdAt: now,
    });
    const after = await repo.loadLedger(orderId, tx);
    if (!after) throw new StaffError("No such order.");
    if (isFullyRefunded(refundFacts(after)))
      await orderRepo.setOrderPaymentStatus(tx, orderId, "REFUNDED", now);
    const locale = localeOf(ledger.order.locale);
    const emailId = await enqueueEmail(
      {
        template: "refund-sent",
        to: ledger.order.customerEmail,
        locale,
        payload: {
          orderNumber: ledger.order.number,
          orderUrl: orderUrl(locale, orderId),
          amount: input.amount,
          method: input.method,
          reference: input.reference,
        },
      },
      { db: tx, now },
    );
    logger.info("refund_recorded", { orderId });
    return { emailIds: [emailId], owed: balanceOf(after).owed, status: "recorded" as const };
  }, TX_OPTIONS);
}

export async function listOwed(): Promise<{ number: number; owed: number; method: string }[]> {
  const out: { number: number; owed: number; method: string }[] = [];
  for (const id of await repo.listRefundCandidateIds()) {
    const ledger = await repo.loadLedger(id);
    if (!ledger) continue;
    const { owed } = balanceOf(ledger);
    if (owed > 0)
      out.push({ number: ledger.order.number, owed, method: ledger.order.paymentMethod });
  }
  return out;
}

const STEPS = ["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] as const;
export type OrderStep = (typeof STEPS)[number];

/** Moves an order one step forward (the state machine decides). Delivery of a COD order records the cash as collected. */
export async function advanceOrder(
  orderNumber: number,
  to: OrderStep,
  deps: Deps = {},
): Promise<void> {
  const now = clock(deps);
  const step = z.enum(STEPS).parse(to);
  const orderId = await repo.findOrderIdByNumber(orderNumber);
  if (!orderId) throw new StaffError(`No order number ${orderNumber}.`);
  await getDb().$transaction(async (tx) => {
    const order = await orderRepo.lockOrderById(tx, orderId);
    if (!order) throw new StaffError("No such order.");
    if (order.paymentMethod === "CARD" && order.paymentStatus !== "PAID")
      throw new StaffError("A card order moves only after it is paid.");
    if (!canTransition(order.status, step))
      throw new StaffError(`Order ${orderNumber} is ${order.status}; it cannot become ${step}.`);
    await orderRepo.setOrderStatus(tx, orderId, step, now);
    await orderRepo.insertStatusEvent(
      tx,
      { orderId, from: order.status, to: step, actorId: null, note: "staff_cli" },
      now,
    );
    if (step === "DELIVERED" && order.paymentMethod === "COD")
      await orderRepo.setOrderPaymentStatus(tx, orderId, "PAID", now);
    if (step === "DELIVERED") await ensureDocuments(tx, orderId, now);
  }, TX_OPTIONS);
  logger.info("order_advanced", { orderId, to: step });
}
