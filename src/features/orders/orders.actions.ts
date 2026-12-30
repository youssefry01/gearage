"use server";

import { locales } from "@/i18n/locales";
import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { RETURN_NOTE_MAX, RETURN_REASONS } from "@/domain/returns";
import { authedAction } from "@/server/actions/client";
import { cancelOrderByCustomer } from "@/server/services/order.service";
import { refreshOrderedProducts } from "@/server/services/revalidate";
import { cancelReturn, requestReturn } from "@/server/services/return.service";

/**
 * Cancels the signed-in person's own PENDING order (ADR 0035). An `authedAction`: the session is proved before
 * any work runs, and the owner is that session's user, never an id from the client, so another person's order id is
 * a NOT_FOUND like an unknown one. The per-IP budget is the action client's; the per-account budget
 * (`order.cancel.user`) and every state check are inside the service, under the order's row lock.
 */
export const cancelOrderAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.object({ orderId: z.uuid() }).strict())
  .action(async ({ parsedInput, ctx }) => {
    const done = await cancelOrderByCustomer(ctx.session.user.id, parsedInput.orderId);
    await refreshOrderedProducts(parsedInput.orderId);
    return done;
  });

const locale = z.enum(locales);

/** A return request for the signed-in person's own delivered order (ADR 0044). The server decides the money. */
export const requestReturnAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(
    z
      .object({
        orderId: z.uuid(),
        reason: z.enum(RETURN_REASONS),
        note: z.string().max(RETURN_NOTE_MAX).nullable(),
        selection: z
          .array(z.object({ componentId: z.uuid(), quantity: z.number().int().min(0).max(999) }))
          .max(500),
        idempotencyKey: z.string().min(8).max(80),
        locale,
      })
      .strict(),
  )
  .action(async ({ parsedInput, ctx }) =>
    requestReturn({ ...parsedInput, userId: ctx.session.user.id }),
  );

export const cancelReturnAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.object({ returnId: z.uuid() }).strict())
  .action(async ({ parsedInput, ctx }) => cancelReturn(ctx.session.user.id, parsedInput.returnId));
