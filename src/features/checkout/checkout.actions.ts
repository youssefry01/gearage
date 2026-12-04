"use server";

import { placeOrderSchema } from "@/domain/checkout";
import { policies } from "@/domain/rate-limit";
import { authedAction } from "@/server/actions/client";
import { placeCodOrder } from "@/server/services/order.service";

/**
 * Places a Cash on Delivery order (M6b-2, ADR 0034). An `authedAction`: the session is proved BEFORE any work runs and
 * the buyer is that session's user, never an id from the client. The IP budget (`checkout.ip`) is enforced by the
 * action client before the input is even validated; the per-account budget (`checkout.user`) is inside the service.
 * The browser sends only the address id, the code as stored on the device, the total it saw, a key generated once per
 * page load, and the terms tick. Lines, prices, stock, discount, delivery and the total are all decided on the server.
 */
export const placeOrderAction = authedAction
  .metadata({ policy: policies.checkoutIp.name })
  .inputSchema(placeOrderSchema)
  .action(async ({ parsedInput, ctx }) =>
    placeCodOrder({
      userId: ctx.session.user.id,
      addressId: parsedInput.addressId,
      promoCode: parsedInput.promoCode,
      expectedTotal: parsedInput.expectedTotal,
      idempotencyKey: parsedInput.idempotencyKey,
      paymentMethod: "COD",
      locale: parsedInput.locale,
      acceptedTerms: parsedInput.acceptedTerms,
    }),
  );
