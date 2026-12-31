import { nextStatuses } from "@/domain/order";
import type { StaffActor } from "@/domain/staff";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import * as orderRepo from "@/server/repositories/order.repository";
import * as protection from "@/server/repositories/protection.repository";
import { recordAudit } from "@/server/services/audit.service";
import { cancelLockedOrderByStaff } from "@/server/services/order.service";

/**
 * Cleaning up after fake orders (ADR 0063): cancels several at once, puts the items back and, when asked, stops those accounts
 * from ordering again. Nobody gets an email, because the addresses are fake and the mail plan is needed for customers. An order that
 * was paid, or has left the shop, is never touched here.
 */
export async function cancelFakeOrders(
  numbers: number[],
  options: { block: boolean },
  actor: StaffActor,
  now = new Date(),
): Promise<{ done: number; kept: number }> {
  const db = getDb();
  const orders = await db.order.findMany({
    where: { number: { in: numbers } },
    select: { id: true, number: true, userId: true },
    orderBy: { number: "asc" },
  });
  let done = 0;
  // One transaction each: stock locks stay short, and one that cannot be cancelled does not undo the others.
  for (const { id, number, userId } of orders) {
    const cancelled = await db.$transaction(
      async (tx) => {
        const order = await orderRepo.lockOrderById(tx, id);
        const unpaid = order?.paymentStatus === "UNPAID" || order?.paymentStatus === "AWAITING";
        if (!order || !unpaid || !nextStatuses(order.status, order.digital).includes("CANCELLED"))
          return false;
        await cancelLockedOrderByStaff(tx, order, actor.id, now, { silent: true });
        if (options.block && userId) await protection.setOrdersBlocked(tx, [userId], now);
        await recordAudit(
          tx,
          actor,
          {
            action: "order.cancelled",
            entityType: "order",
            entityId: id,
            label: String(number),
            details: { from: order.status, reason: "fake order", blocked: options.block },
          },
          now,
        );
        return true;
      },
      { maxWait: 10_000, timeout: 20_000 },
    );
    if (cancelled) done += 1;
  }
  logger.info("fake_orders_cancelled", { done, asked: numbers.length, block: options.block });
  return { done, kept: numbers.length - done };
}

/** Stops one account from ordering, or lets it order again. Staff accounts cannot be stopped this way. */
export async function setCustomerOrdering(
  userId: string,
  allowed: boolean,
  actor: StaffActor,
  now = new Date(),
): Promise<void> {
  await getDb().$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true, role: true, ordersBlockedAt: true },
    });
    if (!user || user.role !== "CUSTOMER") throw new AppError("NOT_FOUND", "No such customer");
    if ((user.ordersBlockedAt === null) === allowed) return;
    await protection.setOrdersBlocked(tx, [userId], allowed ? null : now);
    await recordAudit(
      tx,
      actor,
      {
        action: allowed ? "customer.ordering_allowed" : "customer.ordering_stopped",
        entityType: "customer",
        entityId: userId,
        label: `${user.firstName} ${user.lastName}`,
      },
      now,
    );
  });
}
