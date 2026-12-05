"use server";

import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { authedAction } from "@/server/actions/client";
import { cancelOrderByCustomer } from "@/server/services/order.service";

/**
 * Cancels the signed-in person's own PENDING order (M6b-2b, ADR 0035). An `authedAction`: the session is proved before
 * any work runs, and the owner is that session's user, never an id from the client, so another person's order id is
 * a NOT_FOUND like an unknown one. The per-IP budget is the action client's; the per-account budget
 * (`order.cancel.user`) and every state check are inside the service, under the order's row lock.
 */
export const cancelOrderAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.object({ orderId: z.uuid() }).strict())
  .action(async ({ parsedInput, ctx }) =>
    cancelOrderByCustomer(ctx.session.user.id, parsedInput.orderId),
  );
