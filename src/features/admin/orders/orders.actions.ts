"use server";

import { z } from "zod";
import { optionalText, pounds, requiredText } from "@/domain/admin-input";
import { staffAction } from "@/server/actions/client";
import { addOrderNote, saveSerials } from "@/server/services/admin-order.service";
import { dispatchAfterResponse } from "@/server/services/after-response";
import { deliverHeldOrder } from "@/server/services/gift-code-staff.service";
import * as staff from "@/server/services/return-staff.service";
import { refreshOrderedProducts } from "@/server/services/revalidate";
import { confirmTransfer, transferReference } from "@/server/services/transfer.service";

const orderNumber = z.number().int().positive();
const returnNumber = z.number().int().positive();
const tracking = z.object({ carrier: optionalText(80), number: optionalText(80) });

export const advanceOrderAction = staffAction("orders")
  .inputSchema(
    z.object({
      orderNumber,
      to: z.enum(["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"]),
      tracking: tracking.optional(),
    }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    const done = await staff.advanceOrder(
      i.orderNumber,
      i.to,
      { actor: ctx.staff.actor },
      i.tracking,
    );
    dispatchAfterResponse(done.emailIds);
    return { ok: true };
  });

export const saveTrackingAction = staffAction("orders")
  .inputSchema(z.object({ orderNumber, tracking }))
  .action(async ({ parsedInput: i, ctx }) => {
    await staff.updateTracking(i.orderNumber, i.tracking, { actor: ctx.staff.actor });
    return { ok: true };
  });

export const cancelOrderAction = staffAction("orders")
  .inputSchema(
    z.object({ orderNumber, reason: requiredText(300).pipe(z.string().min(3, "required")) }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    const done = await staff.cancelOrderByStaff(i.orderNumber, i.reason, {
      actor: ctx.staff.actor,
    });
    dispatchAfterResponse(done.emailIds);
    return { ok: true };
  });

export const refuseParcelAction = staffAction("orders")
  .inputSchema(z.object({ orderNumber }))
  .action(async ({ parsedInput: i, ctx }) => {
    await staff.markParcelRefused(i.orderNumber, { actor: ctx.staff.actor });
    return { ok: true };
  });

export const addNoteAction = staffAction("orders")
  .inputSchema(z.object({ orderNumber, body: requiredText(2000) }))
  .action(async ({ parsedInput: i, ctx }) => {
    await addOrderNote(i.orderNumber, i.body, ctx.staff.actor);
    return { ok: true };
  });

export const saveSerialsAction = staffAction("orders")
  .inputSchema(
    z.object({ orderNumber, componentId: z.uuid(), serials: z.string().max(4000, "too_long") }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    await saveSerials(i.orderNumber, i.componentId, i.serials, ctx.staff.actor);
    return { ok: true };
  });

export const decideReturnAction = staffAction("returns")
  .inputSchema(
    z.object({ returnNumber, decision: z.enum(["approve", "reject"]), note: optionalText(300) }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    const done = await staff.decideReturn(i.returnNumber, i.decision, i.note, {
      actor: ctx.staff.actor,
    });
    dispatchAfterResponse(done.emailIds);
    return { ok: true };
  });

export const receiveReturnAction = staffAction("returns")
  .inputSchema(z.object({ returnNumber, restock: z.boolean() }))
  .action(async ({ parsedInput: i, ctx }) => {
    const done = await staff.receiveReturn(
      i.returnNumber,
      { restock: i.restock },
      { actor: ctx.staff.actor },
    );
    dispatchAfterResponse(done.emailIds);
    return { ok: true };
  });

export const recordRefundAction = staffAction("refunds")
  .inputSchema(
    z.object({
      orderNumber,
      returnNumber: returnNumber.nullable(),
      amount: pounds.pipe(z.number().min(1, "amount")),
      method: z.enum(["CARD_REVERSAL", "BANK_TRANSFER", "MOBILE_WALLET", "CASH"]),
      reference: requiredText(100),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const done = await staff.recordRefund(parsedInput, { actor: ctx.staff.actor });
    dispatchAfterResponse(done.emailIds);
    return { ok: true };
  });

/** The money of a transfer has arrived. As good as writing a payment, so it needs the same right as a refund. */
export const confirmTransferAction = staffAction("refunds")
  .inputSchema(z.object({ orderNumber, reference: transferReference }))
  .action(async ({ parsedInput: i, ctx }) => {
    const done = await confirmTransfer(i.orderNumber, i.reference, ctx.staff.actor);
    dispatchAfterResponse(done.emailIds);
    await refreshOrderedProducts(done.orderId);
    return { ok: true };
  });

export const deliverCodesAction = staffAction("codes")
  .inputSchema(z.object({ orderNumber }))
  .action(async ({ parsedInput: i, ctx }) => {
    const done = await deliverHeldOrder(i.orderNumber, ctx.staff.actor);
    dispatchAfterResponse(done.emailIds);
    return { ok: true };
  });
