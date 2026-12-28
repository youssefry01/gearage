"use server";

import { staffAction } from "@/server/actions/client";
import { refreshCatalog } from "@/server/services/revalidate";
import { adjustByStaff, adjustmentSchema } from "@/server/services/admin-stock.service";

export const adjustStockAction = staffAction("inventory")
  .inputSchema(adjustmentSchema)
  .action(async ({ parsedInput, ctx }) => {
    const done = await adjustByStaff(parsedInput, ctx.staff.actor);
    refreshCatalog();
    return done;
  });
