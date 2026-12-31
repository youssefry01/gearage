"use server";

import { z } from "zod";
import { staffAction } from "@/server/actions/client";
import { cancelFakeOrders, setCustomerOrdering } from "@/server/services/admin-protection.service";
import { refreshCatalog } from "@/server/services/revalidate";

export const cancelFakeOrdersAction = staffAction("orders")
  .inputSchema(
    z.object({ numbers: z.array(z.number().int().positive()).min(1).max(100), block: z.boolean() }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    const result = await cancelFakeOrders(i.numbers, { block: i.block }, ctx.staff.actor);
    // The items are for sale again.
    if (result.done > 0) refreshCatalog();
    return result;
  });

export const setCustomerOrderingAction = staffAction("customers")
  .inputSchema(z.object({ userId: z.uuid(), allowed: z.boolean() }))
  .action(async ({ parsedInput: i, ctx }) => {
    await setCustomerOrdering(i.userId, i.allowed, ctx.staff.actor);
    return { ok: true };
  });
