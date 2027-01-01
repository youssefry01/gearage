import { z } from "zod";
import { AppError } from "@/lib/errors";
import * as repo from "@/server/repositories/live.repository";

/** What an open page compares to learn that something changed (ADR 0067). A page reads it BEFORE its data, so nothing slips between. */
export const getOrdersStamp = () => repo.ordersStamp();

export async function getOrderStamp(userId: string, orderId: string): Promise<string> {
  const stamp = z.uuid().safeParse(orderId).success ? await repo.orderStamp(userId, orderId) : null;
  if (stamp === null) throw new AppError("NOT_FOUND", "Order not found");
  return stamp;
}
