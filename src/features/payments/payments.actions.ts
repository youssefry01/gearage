"use server";

import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { authedAction } from "@/server/actions/client";
import { answerMockPayment } from "@/server/services/mock-gateway.service";
import { startCardPayment } from "@/server/services/payment.service";

/**
 * "Pay now" for an order that is waiting for its card payment (M7a-2, ADR 0037). The owner is the session's user, never
 * an id from the client; every state rule (is the order payable, is the stock hold alive, the per-account budget) is in
 * `startCardPayment`. The answer is only the address of the gateway's page.
 */
export const payNowAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.object({ orderId: z.uuid() }).strict())
  .action(async ({ parsedInput, ctx }) => {
    const started = await startCardPayment(ctx.session.user.id, parsedInput.orderId);
    return { redirectUrl: started.redirectUrl };
  });

/**
 * The buttons on the stand-in gateway page. The service refuses unless the configured gateway is the mock, so in a
 * real deployment this is a NOT_FOUND like any unknown action target.
 */
export const mockGatewayAction = authedAction
  .metadata({ policy: policies.authSession.name })
  .inputSchema(z.object({ paymentId: z.uuid(), answer: z.enum(["pay", "decline"]) }).strict())
  .action(async ({ parsedInput, ctx }) =>
    answerMockPayment(ctx.session.user.id, parsedInput.paymentId, parsedInput.answer),
  );
