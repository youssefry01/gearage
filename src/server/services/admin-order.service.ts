import { knownCustomers } from "@/server/repositories/protection.repository";
import { z } from "zod";
import { gatewayReference, unrecordedGatewayRefund } from "@/domain/gateway-refund";
import { orderAwaitsPayment } from "@/domain/payment";
import { deliversAtOnce, nextStatuses, ORDER_STATUSES, type OrderStatus } from "@/domain/order";
import { PAYMENT_METHODS } from "@/domain/payment-settings";
import { parseSerials } from "@/domain/serials";
import type { StaffActor } from "@/domain/staff";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/admin-order.repository";
import { codesForStaff } from "@/server/repositories/gift-code.repository";
import { gatewayRefundReports } from "@/server/repositories/payment.repository";
import { loadLedger } from "@/server/repositories/return.repository";
import { recordAudit } from "@/server/services/audit.service";
import { expireUnpaidCardOrders } from "@/server/services/order.service";
import { balanceOf } from "@/server/services/return-ledger";

export const ADMIN_PAGE_SIZE = 25;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
export type RawQuery = Record<string, string | string[] | undefined>;
export const pageOf = (q: RawQuery): number => {
  const n = Number(one(q.page));
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
};
export const textOf = (q: RawQuery, key: string, max = 100): string =>
  (one(q[key]) ?? "").trim().slice(0, max);
export const pickOf = <T extends string>(
  q: RawQuery,
  key: string,
  allowed: readonly T[],
): T | undefined => {
  const v = one(q[key]);
  return allowed.find((a) => a === v);
};
export const pagesOf = (total: number, size = ADMIN_PAGE_SIZE) =>
  Math.max(1, Math.ceil(total / size));

export async function listAdminOrders(query: RawQuery) {
  const filter: repo.OrderFilter = {
    q: textOf(query, "q") || undefined,
    status: pickOf(query, "status", ORDER_STATUSES),
    payment: pickOf(query, "payment", ["unpaid", "paid", "refund_due"] as const),
    method: pickOf(query, "method", PAYMENT_METHODS),
  };
  const page = pageOf(query);
  const [{ rows, total }, counts] = await Promise.all([
    repo.listOrders(filter, { skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE }),
    repo.countByStatus(),
  ]);
  const known = await knownCustomers(
    getDb(),
    rows.flatMap((r) => (r.userId ? [r.userId] : [])),
  );
  return {
    filter,
    page,
    rows: rows.map((r) => ({ ...r, isNew: r.userId !== null && !known.has(r.userId) })),
    total,
    pages: pagesOf(total),
    counts,
  };
}

/** Everything staff need on one screen, with what may happen next already decided by the state machine. */
export async function getAdminOrder(number: number) {
  if (!Number.isInteger(number) || number < 1 || number > 2_000_000_000) return null;
  await expireUnpaidCardOrders({}, 1, { number });
  const order = await repo.findOrderByNumber(number);
  if (!order) return null;
  const [ledger, reports, names] = await Promise.all([
    loadLedger(order.id),
    gatewayRefundReports(order.id),
    repo.namesOf([...new Set(order.events.flatMap((e) => (e.actorId ? [e.actorId] : [])))]),
  ]);
  const waitingForMoney = order.paymentMethod !== "COD" && order.paymentStatus !== "PAID";
  const next = nextStatuses(order.status as OrderStatus, order.digital);
  const costs = order.items.flatMap((i) => i.components.map((c) => c.costTotal));
  const known = costs.every((c) => c !== null);
  return {
    ...order,
    names,
    balance: ledger ? balanceOf(ledger) : { collected: 0, due: 0, refunded: 0, owed: 0 },
    /** Money the gateway says went back but that is not recorded on the order. */
    gatewayRefund: unrecordedGatewayRefund(
      reports.map((r) => ({
        reference: gatewayReference(r.provider, r.transactionId),
        refundedTotal: r.refundedTotal,
      })),
      order.refunds,
    ),
    /** Goods after the promo, less their cost and the VAT inside the price. Null when a cost is unknown. */
    margin: known
      ? order.subtotal -
        order.promoDiscount -
        order.vatTotal -
        costs.reduce<number>((n, c) => n + (c ?? 0), 0)
      : null,
    forward:
      waitingForMoney || order.digital
        ? null
        : (next.find((s) => s !== "CANCELLED" && s !== "RETURNED") ?? null),
    canCancel: next.includes("CANCELLED"),
    canRefuse: order.status === "SHIPPED",
    waitingForMoney,
    /** Money sent outside the site that staff have to confirm (ADR 0059). */
    canConfirmTransfer: order.paymentMethod === "TRANSFER" && orderAwaitsPayment(order),
    /** Paid gift cards that wait until someone has looked at the order. */
    canDeliverCodes: deliversAtOnce(order) && order.paymentStatus === "PAID",
    codes: order.digital ? await codesForStaff(order.id) : [],
  };
}
export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>;

export async function addOrderNote(
  number: number,
  body: string,
  actor: StaffActor,
  now = new Date(),
) {
  const text = z.string().trim().min(1).max(2000).parse(body);
  const order = await repo.findOrderByNumber(number);
  if (!order) throw new AppError("NOT_FOUND", "No such order");
  await getDb().$transaction(async (tx) => {
    await repo.insertNote(tx, {
      orderId: order.id,
      authorId: actor.id,
      authorLabel: actor.label,
      body: text,
      createdAt: now,
    });
    await recordAudit(
      tx,
      actor,
      { action: "order.note_added", entityType: "order", entityId: order.id, label: `#${number}` },
      now,
    );
  });
}

/** Stores the serial numbers of one part of an order. A serial already sent with the same product is a typing mistake. */
export async function saveSerials(
  number: number,
  componentId: string,
  text: string,
  actor: StaffActor,
  now = new Date(),
) {
  const refuse = (issue: string) =>
    new AppError("CONFLICT", "Serial numbers refused", { details: { field: "serials", issue } });
  await getDb().$transaction(async (tx) => {
    const part = await repo.findComponent(tx, number, componentId);
    if (!part) throw new AppError("NOT_FOUND", "No such part in this order");
    const parsed = parseSerials(text, part.quantity);
    if (!parsed.ok) throw refuse(parsed.issue);
    if (await repo.serialSentElsewhere(tx, part, parsed.serials)) throw refuse("serial_used");
    await repo.setSerials(tx, part.id, parsed.serials, now);
    await recordAudit(
      tx,
      actor,
      {
        action: "order.serials_saved",
        entityType: "order",
        entityId: part.orderItem.orderId,
        label: `#${number}`,
        details: { sku: part.sku, count: parsed.serials.length },
      },
      now,
    );
  });
}

export async function listAdminReturns(query: RawQuery) {
  const page = pageOf(query);
  const open = textOf(query, "view") !== "all";
  const { rows, total } = await repo.listReturns(open, {
    skip: (page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  return { rows, total, page, pages: pagesOf(total), open };
}
