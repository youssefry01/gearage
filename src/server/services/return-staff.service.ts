import { z } from "zod";
import { formatPrice } from "@/domain/money";
import { isFullyRefunded } from "@/domain/refund";
import { canTransition, restockEntries } from "@/domain/order";
import { restocksByDefault, type ReturnStatus } from "@/domain/returns";
import type { StaffActor } from "@/domain/staff";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as orderRepo from "@/server/repositories/order.repository";
import * as repo from "@/server/repositories/return.repository";
import { recordAudit } from "@/server/services/audit.service";
import { enqueueEmail } from "@/server/services/email.service";
import { cancelLockedOrderByStaff } from "@/server/services/order.service";
import { restockUnits } from "@/server/services/inventory.service";
import { ensureDocuments } from "@/server/services/invoice.service";
import { balanceOf, refundFacts } from "@/server/services/return-ledger";
import { orderUrl } from "@/server/services/return.service";

/**
 * What staff do with orders, returns and refunds (ADR 0044, 0046). Called by the admin area's actions, which prove who is
 * acting first, and by `scripts/ops.ts`. With an `actor` the change is written to the audit log in the same transaction.
 * Every function returns the ids of the emails it queued; the caller sends them.
 */
export type StaffDeps = { now?: () => Date; actor?: StaffActor };
type Deps = StaffDeps;
const clock = (deps: Deps): Date => (deps.now ?? (() => new Date()))();
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;

export class StaffError extends AppError {
  /** `issue` is what the admin area translates; the message is for the command line. */
  constructor(message: string, issue = "conflict") {
    super("CONFLICT", message, { details: { issue } });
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

async function audit(
  tx: Parameters<typeof orderRepo.lockOrderById>[0],
  deps: Deps,
  now: Date,
  entry: {
    action: string;
    orderId: string;
    orderNumber: number;
    details?: Record<string, unknown>;
  },
) {
  if (!deps.actor) return;
  await recordAudit(
    tx,
    deps.actor,
    {
      action: entry.action,
      entityType: "order",
      entityId: entry.orderId,
      label: `#${entry.orderNumber}`,
      details: entry.details,
    },
    now,
  );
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
    throw new StaffError("A rejection needs --note: the customer is told why.", "note_required");
  const orderId = await orderIdOfReturn(returnNumber);
  return getDb().$transaction(async (tx) => {
    const ledger = await lockedLedger(tx, orderId);
    const request = ledger.returns.find((r) => r.number === returnNumber);
    if (!request) throw new StaffError(`No return number ${returnNumber}.`);
    if (request.status !== "REQUESTED")
      throw new StaffError(
        `Return ${returnNumber} is ${request.status}, not REQUESTED.`,
        "return_state",
      );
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
    await audit(tx, deps, now, {
      action: approved ? "return.approved" : "return.rejected",
      orderId,
      orderNumber: ledger.order.number,
      details: { return: returnNumber, ...(note ? { note } : {}) },
    });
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
      throw new StaffError(
        `Return ${returnNumber} is ${request.status}, not APPROVED.`,
        "return_state",
      );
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
        await restockUnits(
          entries,
          { reason: "RETURN_RESTOCK", orderId, actorId: deps.actor?.id },
          { tx, now },
        );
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
          actorId: deps.actor?.id ?? null,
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
    await audit(tx, deps, now, {
      action: "return.received",
      orderId,
      orderNumber: ledger.order.number,
      details: { return: returnNumber, restocked: restock },
    });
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
        throw new StaffError(
          "That reference is already recorded with a different amount.",
          "reference_used",
        );
      return { emailIds: [], owed: balanceOf(ledger).owed, status: "already_recorded" as const };
    }
    const balance = balanceOf(ledger);
    if (input.amount > balance.owed)
      throw new StaffError(
        `Only ${formatPrice(balance.owed, "en")} is owed on this order.`,
        "more_than_owed",
      );

    let returnId: string | null = null;
    if (input.returnNumber !== null) {
      const request = ledger.returns.find((r) => r.number === input.returnNumber);
      if (!request || request.status !== "RECEIVED")
        throw new StaffError("That return is not a received return of this order.", "return_state");
      const already = ledger.refunds
        .filter((r) => r.returnId === request.id)
        .reduce((n, r) => n + r.amount, 0);
      if (input.amount > request.itemsRefund + request.shippingRefund - already)
        throw new StaffError("That is more than this return is owed.", "more_than_owed");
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
    await audit(tx, deps, now, {
      action: "refund.recorded",
      orderId,
      orderNumber: ledger.order.number,
      details: { amount: input.amount, method: input.method, reference: input.reference },
    });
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

const trackingInput = z.object({
  carrier: z
    .string()
    .trim()
    .max(80)
    .nullish()
    .transform((v) => v || null),
  number: z
    .string()
    .trim()
    .max(80)
    .nullish()
    .transform((v) => v || null),
});
export type TrackingInput = z.input<typeof trackingInput>;

/**
 * Moves an order one step forward (the state machine decides). Delivery of a COD order records the cash as collected.
 * Shipping stores the courier and tracking number and tells the shopper.
 */
export async function advanceOrder(
  orderNumber: number,
  to: OrderStep,
  deps: Deps = {},
  tracking: TrackingInput = {},
): Promise<{ emailIds: string[] }> {
  const now = clock(deps);
  const step = z.enum(STEPS).parse(to);
  const track = trackingInput.parse(tracking);
  const orderId = await repo.findOrderIdByNumber(orderNumber);
  if (!orderId) throw new StaffError(`No order number ${orderNumber}.`, "no_order");
  const emailIds = await getDb().$transaction(async (tx) => {
    const order = await orderRepo.lockOrderById(tx, orderId);
    if (!order) throw new StaffError("No such order.", "no_order");
    if (order.paymentMethod === "CARD" && order.paymentStatus !== "PAID")
      throw new StaffError("A card order moves only after it is paid.", "not_paid");
    if (!canTransition(order.status, step))
      throw new StaffError(
        `Order ${orderNumber} is ${order.status}; it cannot become ${step}.`,
        "order_state",
      );
    await orderRepo.setOrderStatus(tx, orderId, step, now);
    await orderRepo.insertStatusEvent(
      tx,
      {
        orderId,
        from: order.status,
        to: step,
        actorId: deps.actor?.id ?? null,
        note: deps.actor ? "staff" : "staff_cli",
      },
      now,
    );
    if (step === "DELIVERED" && order.paymentMethod === "COD")
      await orderRepo.setOrderPaymentStatus(tx, orderId, "PAID", now);
    if (step === "DELIVERED") await ensureDocuments(tx, orderId, now);
    await audit(tx, deps, now, {
      action: `order.${step.toLowerCase()}`,
      orderId,
      orderNumber,
      details: step === "SHIPPED" ? track : undefined,
    });
    if (step !== "SHIPPED") return [];
    await orderRepo.setOrderTracking(tx, orderId, track, now);
    const row = await orderRepo.findOrderById(orderId, tx);
    if (!row) return [];
    const locale = localeOf(row.locale);
    return [
      await enqueueEmail(
        {
          template: "order-shipped",
          to: row.customerEmail,
          locale,
          payload: {
            number: row.number,
            orderUrl: orderUrl(locale, orderId),
            carrier: track.carrier,
            trackingNumber: track.number,
            etaMinDays: row.etaMinDays,
            etaMaxDays: row.etaMaxDays,
          },
        },
        { db: tx, now },
      ),
    ];
  }, TX_OPTIONS);
  logger.info("order_advanced", { orderId, to: step });
  return { emailIds };
}

/** Corrects the courier or tracking number after the parcel left. */
export async function updateTracking(
  orderNumber: number,
  tracking: TrackingInput,
  deps: Deps = {},
) {
  const now = clock(deps);
  const track = trackingInput.parse(tracking);
  const orderId = await repo.findOrderIdByNumber(orderNumber);
  if (!orderId) throw new StaffError(`No order number ${orderNumber}.`, "no_order");
  await getDb().$transaction(async (tx) => {
    const order = await orderRepo.lockOrderById(tx, orderId);
    if (order?.status !== "SHIPPED")
      throw new StaffError("Only a shipped order has tracking.", "order_state");
    await orderRepo.setOrderTracking(tx, orderId, track, now);
    await audit(tx, deps, now, {
      action: "order.tracking_changed",
      orderId,
      orderNumber,
      details: track,
    });
  }, TX_OPTIONS);
}

/** The store cancels an order that has not left. Stock, promo use and money owed are handled like any cancellation. */
export async function cancelOrderByStaff(orderNumber: number, reason: string, deps: Deps = {}) {
  const now = clock(deps);
  const why = z.string().trim().min(3).max(300).parse(reason);
  const orderId = await repo.findOrderIdByNumber(orderNumber);
  if (!orderId) throw new StaffError(`No order number ${orderNumber}.`, "no_order");
  return getDb().$transaction(async (tx) => {
    const order = await orderRepo.lockOrderById(tx, orderId);
    if (!order) throw new StaffError("No such order.", "no_order");
    const emailId = await cancelLockedOrderByStaff(tx, order, deps.actor?.id ?? null, now);
    await audit(tx, deps, now, {
      action: "order.cancelled",
      orderId,
      orderNumber,
      details: { from: order.status, reason: why },
    });
    return { emailIds: emailId ? [emailId] : [] };
  }, TX_OPTIONS);
}

/**
 * The parcel came back without being accepted (refused at the door, or nobody there). The units go back on the shelf, a
 * card payment becomes owed, and no invoice exists because nothing was delivered (ADR 0044, 0045).
 */
export async function markParcelRefused(orderNumber: number, deps: Deps = {}) {
  const now = clock(deps);
  const orderId = await repo.findOrderIdByNumber(orderNumber);
  if (!orderId) throw new StaffError(`No order number ${orderNumber}.`, "no_order");
  await getDb().$transaction(async (tx) => {
    const order = await orderRepo.lockOrderById(tx, orderId);
    if (order?.status !== "SHIPPED")
      throw new StaffError("Only a shipped order can come back refused.", "order_state");
    const entries = restockEntries(await orderRepo.partsOfOrder(tx, orderId));
    if (entries.length > 0)
      await restockUnits(
        entries,
        { reason: "RETURN_RESTOCK", orderId, actorId: deps.actor?.id },
        { tx, now },
      );
    await orderRepo.setOrderStatus(tx, orderId, "RETURNED", now);
    if (order.paymentStatus === "PAID")
      await orderRepo.setOrderPaymentStatus(tx, orderId, "REFUND_DUE", now);
    await orderRepo.insertStatusEvent(
      tx,
      {
        orderId,
        from: "SHIPPED",
        to: "RETURNED",
        actorId: deps.actor?.id ?? null,
        note: "refused",
      },
      now,
    );
    await audit(tx, deps, now, { action: "order.refused", orderId, orderNumber });
  }, TX_OPTIONS);
}
