import { z } from "zod";
import type { GatewayEventKind } from "@/domain/payment";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { verifyPaymobHmac } from "./paymob-hmac";
import type {
  PaymentProvider,
  SessionRequest,
  SessionResult,
  WebhookInput,
  WebhookParse,
} from "./provider";

/**
 * Paymob Accept adapter (ADR 0036): the Intention API with Unified Checkout.
 *  - `POST {base}/v1/intention/` with `Authorization: Token <secret key>` creates the payment and returns a
 *    `client_secret` and the gateway's order id (`intention_order_id`).
 *  - The shopper is sent to Paymob's checkout for Egypt with `publicKey` and `clientSecret`, and pays there.
 *  - The result arrives as a "transaction processed" POST to `notification_url`, signed as in `paymob-hmac.ts`.
 *    The browser redirect is NEVER trusted for the outcome (Paymob's own advice, and ours).
 * Verified against Paymob's documentation and with a real test payment (2026-12-29).
 * Amounts: our piastres are Paymob's "cents" (1 EGP = 100), so no conversion happens anywhere.
 */
/** Unified Checkout has its own address per country; this store sells in Egypt only. */
const CHECKOUT_URL = "https://eg.checkout.paymob.com/";

export type PaymobConfig = {
  secretKey: string;
  publicKey: string;
  hmacSecret: string;
  integrationId: number;
  baseUrl: string;
};

const intentionResponse = z.object({
  client_secret: z.string().min(1),
  intention_order_id: z.union([z.number(), z.string()]),
});

const transaction = z.object({
  id: z.union([z.number(), z.string()]),
  amount_cents: z.number().int(),
  currency: z.string().min(1).max(8),
  success: z.boolean(),
  pending: z.boolean().optional(),
  is_refunded: z.boolean().optional(),
  refunded_amount_cents: z.number().int().nullish(),
  is_refund: z.boolean().optional(),
  is_voided: z.boolean().optional(),
  is_void: z.boolean().optional(),
  is_auth: z.boolean().optional(),
  is_capture: z.boolean().optional(),
  has_parent_transaction: z.boolean().optional(),
  order: z.object({
    id: z.union([z.number(), z.string()]),
    merchant_order_id: z.union([z.string(), z.number(), z.null()]).optional(),
  }),
});

/** What the flags of a transaction object mean for us. Anything that is not a plain successful charge never pays an order. */
export function kindOfTransaction(t: z.infer<typeof transaction>): GatewayEventKind {
  // Said on the ORIGINAL payment once money went back; it carries the running total.
  if (t.is_refunded === true) return "REFUNDED";
  if (t.is_voided === true) return "VOIDED";
  // A follow-up transaction (capture, or the refund's own leg): the original payment reports the result, so record only.
  if (t.is_refund === true || t.is_void === true || t.has_parent_transaction === true)
    return "PENDING";
  if (t.is_auth === true && t.is_capture !== true) return "PENDING"; // authorised, not captured: no money yet
  if (t.pending === true) return "PENDING";
  return t.success ? "SUCCEEDED" : "FAILED";
}

const splitName = (full: string): { first: string; last: string } => {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] ?? "NA", last: parts.slice(1).join(" ") || "NA" };
};

export function createPaymobProvider(
  cfg: PaymobConfig,
  fetchImpl: typeof fetch = fetch,
): PaymentProvider {
  return {
    name: "paymob",

    async createSession(r: SessionRequest): Promise<SessionResult> {
      const { first, last } = splitName(r.customer.name);
      let response: Response;
      try {
        response = await fetchImpl(`${cfg.baseUrl.replace(/\/+$/, "")}/v1/intention/`, {
          method: "POST",
          headers: { Authorization: `Token ${cfg.secretKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: r.amount,
            currency: "EGP",
            payment_methods: [cfg.integrationId],
            // One line for the whole order: the items must add up to the amount, and the order total already contains
            // delivery and the promo discount. The shopper sees the order number, nothing else is sent.
            items: [
              {
                name: `Order ${r.orderNumber}`,
                amount: r.amount,
                description: `Order ${r.orderNumber}`,
                quantity: 1,
              },
            ],
            billing_data: {
              first_name: first,
              last_name: last,
              email: r.customer.email,
              phone_number: r.customer.phone,
            },
            special_reference: r.paymentId,
            expiration: r.expiresInSeconds,
            notification_url: r.notifyUrl,
            redirection_url: r.returnUrl,
          }),
          signal: AbortSignal.timeout(15_000),
          cache: "no-store",
        });
      } catch (cause) {
        logger.error("paymob_session_unreachable", { paymentId: r.paymentId });
        throw new AppError("UNAVAILABLE", "The payment service could not be reached", { cause });
      }
      if (!response.ok) {
        // The body can echo the request (customer details), so only the status is logged.
        logger.error("paymob_session_rejected", {
          paymentId: r.paymentId,
          status: response.status,
        });
        throw new AppError("UNAVAILABLE", "The payment service refused the request");
      }
      const parsed = intentionResponse.safeParse(await response.json().catch(() => null));
      if (!parsed.success) {
        logger.error("paymob_session_bad_response", { paymentId: r.paymentId });
        throw new AppError("UNAVAILABLE", "The payment service sent an unexpected answer");
      }
      const url = new URL(CHECKOUT_URL);
      url.searchParams.set("publicKey", cfg.publicKey);
      url.searchParams.set("clientSecret", parsed.data.client_secret);
      return { providerRef: String(parsed.data.intention_order_id), redirectUrl: url.toString() };
    },

    parseWebhook({ rawBody, searchParams }: WebhookInput): WebhookParse {
      let body: unknown;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return { ok: false, reason: "malformed" };
      }
      const envelope = z
        .object({ type: z.string(), obj: z.record(z.string(), z.unknown()) })
        .safeParse(body);
      if (!envelope.success) return { ok: false, reason: "malformed" };
      // The same URL also receives card-token notices (a different signature scheme): not about a payment, so ignored.
      if (envelope.data.type !== "TRANSACTION") return { ok: false, reason: "ignored" };

      // THE check. Nothing below runs for an unsigned or wrongly signed message.
      if (!verifyPaymobHmac(envelope.data.obj, searchParams.get("hmac"), cfg.hmacSecret))
        return { ok: false, reason: "bad_signature" };

      const t = transaction.safeParse(envelope.data.obj);
      if (!t.success) return { ok: false, reason: "malformed" };
      const kind = kindOfTransaction(t.data);
      const ref = t.data.order.merchant_order_id;
      // Not among the signed fields, so it is never trusted beyond what is paid and owed (gateway-refund.ts).
      const refundedTotal =
        kind === "VOIDED"
          ? t.data.amount_cents
          : kind === "REFUNDED"
            ? t.data.refunded_amount_cents || null
            : null;
      return {
        ok: true,
        event: {
          provider: "paymob",
          // Each further partial refund raises the total, and is a new event.
          eventId: [t.data.id, kind, ...(refundedTotal ? [refundedTotal] : [])].join(":"),
          kind,
          providerRef: String(t.data.order.id),
          merchantReference: ref === null || ref === undefined ? null : String(ref),
          transactionId: String(t.data.id),
          amount: t.data.amount_cents,
          currency: t.data.currency,
          refundedTotal,
        },
      };
    },
  };
}
