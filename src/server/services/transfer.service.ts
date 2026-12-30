import { z } from "zod";
import { orderAwaitsPayment } from "@/domain/payment";
import type { StaffActor } from "@/domain/staff";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as orderRepo from "@/server/repositories/order.repository";
import { insertConfirmedTransfer } from "@/server/repositories/payment.repository";
import { recordAudit } from "@/server/services/audit.service";
import { completePaidOrder, secureStock } from "@/server/services/payment.service";

/**
 * Money that arrived outside the site (ADR 0059). Staff look at the account, then record the transfer's reference: the order is
 * paid from that moment, exactly as if a gateway had said so, and gift cards are delivered at once. The reference is unique
 * in the database, so one transfer can never pay for two orders.
 */
const refuse = (issue: string, field?: string) =>
  new AppError("CONFLICT", issue, { details: { issue, ...(field ? { field } : {}) } });

export const transferReference = z.string().trim().min(3, "required").max(100, "too_long");

export async function confirmTransfer(
  orderNumber: number,
  reference: string,
  actor: StaffActor,
  now = new Date(),
): Promise<{ emailIds: string[]; orderId: string }> {
  const found = await getDb().order.findUnique({
    where: { number: orderNumber },
    select: { id: true },
  });
  if (!found) throw new AppError("NOT_FOUND", "No such order");
  try {
    const emailIds = await getDb().$transaction(
      async (tx) => {
        const order = await orderRepo.lockOrderById(tx, found.id);
        if (!order || order.paymentMethod !== "TRANSFER" || !orderAwaitsPayment(order))
          throw refuse("order_state");
        // Held since it was placed. Only when that ran out moments ago are the units looked for again.
        if (!(await secureStock(tx, order.id, "convert_reservation", now)))
          throw refuse("stock_gone");
        await insertConfirmedTransfer(
          tx,
          { orderId: order.id, amount: order.total, reference: reference.toUpperCase() },
          now,
        );
        const ids = await completePaidOrder(tx, order.id, now);
        await recordAudit(
          tx,
          actor,
          {
            action: "order.transfer_confirmed",
            entityType: "order",
            entityId: order.id,
            label: `#${orderNumber}`,
            details: { amount: order.total, reference },
          },
          now,
        );
        return ids;
      },
      { maxWait: 10_000, timeout: 20_000 },
    );
    logger.info("transfer_confirmed", { orderId: found.id });
    return { emailIds, orderId: found.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      throw refuse("reference_used", "reference");
    throw error;
  }
}
