import type { Locale } from "@/i18n/locales";
import { localeOr } from "@/i18n/locales";
import { randomUUID } from "node:crypto";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { getPaymentProvider } from "@/server/payments";
import { MOCK_SIGNATURE_HEADER, signMockBody } from "@/server/payments/mock";
import * as paymentRepo from "@/server/repositories/payment.repository";
import { applyGatewayEvent } from "@/server/services/payment.service";

/**
 * The stand-in gateway's behaviour (ADR 0037). It exists for development and tests only: every function refuses
 * (NOT_FOUND, like an unknown page) unless the configured gateway IS the mock, and the mock itself is refused in
 * production by the environment checks.
 *
 * It is deliberately NOT a shortcut around the real path. "Paying" here builds the same kind of message a gateway
 * would send, SIGNS it with the mock's key, hands it to the mock adapter's `parseWebhook` (signature checked first) and
 * then to `applyGatewayEvent`, the one place an order becomes paid. So an e2e run through this page exercises the
 * signature check, the amount check, the stock conversion and the confirmation email exactly as a real payment would.
 */
const notFound = () => new AppError("NOT_FOUND", "Not found");

function requireMock() {
  const provider = getPaymentProvider();
  if (!provider || provider.name !== "mock") throw notFound();
  return provider;
}

export type MockGatewayView = {
  paymentId: string;
  orderId: string;
  orderNumber: number;
  /** Piastres. */
  amount: number;
  locale: Locale;
  /** Whether this attempt can still be answered: it is open and the order still waits. */
  open: boolean;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getMockGatewayView(
  userId: string,
  paymentId: string,
): Promise<MockGatewayView> {
  requireMock();
  if (!UUID.test(paymentId)) throw notFound();
  const row = await paymentRepo.readPaymentOfUser(userId, paymentId);
  if (!row || row.provider !== "mock") throw notFound();
  return {
    paymentId: row.id,
    orderId: row.orderId,
    orderNumber: row.order.number,
    amount: row.amount,
    locale: localeOr(row.order.locale),
    open:
      row.status === "CREATED" &&
      row.order.paymentStatus === "AWAITING" &&
      row.expiresAt > new Date(),
  };
}

export type MockAnswer = "pay" | "decline";

/** Answers the attempt the way a gateway would: a signed message to the shared handler. Returns what the handler did. */
export async function answerMockPayment(
  userId: string,
  paymentId: string,
  answer: MockAnswer,
): Promise<{ outcome: string }> {
  const provider = requireMock();
  const view = await getMockGatewayView(userId, paymentId);
  const row = await paymentRepo.readPaymentOfUser(userId, view.paymentId);
  if (!row?.providerRef) throw new AppError("CONFLICT", "The payment is not open");

  const rawBody = JSON.stringify({
    kind: answer === "pay" ? "SUCCEEDED" : "FAILED",
    providerRef: row.providerRef,
    merchantReference: row.id,
    transactionId: `mocktx_${randomUUID()}`,
    amount: row.amount,
    currency: row.currency,
  });
  const parsed = provider.parseWebhook({
    rawBody,
    searchParams: new URLSearchParams(),
    headers: new Headers({ [MOCK_SIGNATURE_HEADER]: signMockBody(rawBody, getEnv().AUTH_SECRET) }),
  });
  if (!parsed.ok)
    throw new AppError("INTERNAL", "The stand-in gateway could not sign its own message");
  return applyGatewayEvent(parsed.event);
}
