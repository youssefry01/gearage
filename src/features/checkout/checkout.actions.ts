"use server";

import { placeOrderSchema } from "@/domain/checkout";
import { policies } from "@/domain/rate-limit";
import { logger } from "@/lib/logger";
import { authedAction } from "@/server/actions/client";
import { placeCardOrder, placeCodOrder, placeTransferOrder } from "@/server/services/order.service";
import { startCardPayment } from "@/server/services/payment.service";
import { refreshOrderedProducts } from "@/server/services/revalidate";

/**
 * Places an order (ADR 0034; card, ADR 0037). An `authedAction`: the session is proved BEFORE any
 * work runs and the buyer is that session's user, never an id from the client. The IP budget (`checkout.ip`) is
 * enforced by the action client before the input is even validated; the per-account budget (`checkout.user`) is inside
 * the service. The browser sends only the address id, the code as stored on the device, the total it saw, a key
 * generated once per page load, the terms tick and the payment method. Lines, prices, stock, discount, delivery and the
 * total are all decided on the server.
 *
 * Transfer: the order waits with its stock held; the confirmation page says where to send the money (ADR 0059).
 * Card: the order is placed first (AWAITING, stock held), then the gateway page is opened. If opening it fails the
 * order still exists and the answer carries `redirectUrl: null`: the browser goes to the payment-return page, which
 * offers "Pay now". The order is never lost because a gateway was slow.
 */
export const placeOrderAction = authedAction
  .metadata({ policy: policies.checkoutIp.name })
  .inputSchema(placeOrderSchema)
  .action(async ({ parsedInput, ctx }) => {
    const common = {
      userId: ctx.session.user.id,
      kind: parsedInput.kind,
      addressId: parsedInput.addressId,
      acceptedCodeTerms: parsedInput.acceptedCodeTerms,
      promoCode: parsedInput.promoCode,
      expectedTotal: parsedInput.expectedTotal,
      idempotencyKey: parsedInput.idempotencyKey,
      locale: parsedInput.locale,
      acceptedTerms: parsedInput.acceptedTerms,
    };
    if (parsedInput.paymentMethod === "COD") {
      const placed = await placeCodOrder({ ...common, paymentMethod: "COD" });
      await refreshOrderedProducts(placed.orderId);
      return { ...placed, method: "COD" as const, redirectUrl: null };
    }
    if (parsedInput.paymentMethod === "TRANSFER") {
      const placed = await placeTransferOrder({ ...common, paymentMethod: "TRANSFER" });
      await refreshOrderedProducts(placed.orderId);
      return { ...placed, method: "TRANSFER" as const, redirectUrl: null };
    }
    const placed = await placeCardOrder({ ...common, paymentMethod: "CARD" });
    await refreshOrderedProducts(placed.orderId);
    try {
      const started = await startCardPayment(ctx.session.user.id, placed.orderId);
      return { ...placed, method: "CARD" as const, redirectUrl: started.redirectUrl };
    } catch (error) {
      logger.warn("card_payment_not_opened", { orderId: placed.orderId, err: error });
      return { ...placed, method: "CARD" as const, redirectUrl: null };
    }
  });
