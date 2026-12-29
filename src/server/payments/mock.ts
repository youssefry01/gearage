import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { GatewayEvent } from "@/domain/payment";
import type {
  PaymentProvider,
  SessionRequest,
  SessionResult,
  WebhookInput,
  WebhookParse,
} from "./provider";

/**
 * A fake gateway for development and tests (ADR 0036). It behaves like a real one where it matters: the "gateway page"
 * is a separate step from our server, the outcome arrives as a SIGNED server-to-server callback to the
 * same webhook route, and the browser return is not trusted. It is refused in production by the environment checks and
 * test mode always selects it, so a test run can never reach a real gateway.
 *
 * The signature is an HMAC-SHA256 of the raw body, keyed from AUTH_SECRET, in the `x-mock-signature` header.
 */
export const MOCK_SIGNATURE_HEADER = "x-mock-signature";

export const mockSecret = (authSecret: string): string =>
  createHmac("sha256", authSecret).update("mock-gateway:v1").digest("hex");

export const signMockBody = (rawBody: string, authSecret: string): string =>
  createHmac("sha256", mockSecret(authSecret)).update(rawBody).digest("hex");

const body = z.object({
  kind: z.enum(["SUCCEEDED", "FAILED", "PENDING", "REFUNDED", "VOIDED"]),
  providerRef: z.string().min(1).max(100),
  merchantReference: z.string().min(1).max(100).nullable(),
  transactionId: z.string().min(1).max(100),
  amount: z.number().int().min(0),
  currency: z.string().min(1).max(8),
  refundedTotal: z.number().int().min(0).optional(),
});

export function createMockProvider(opts: { authSecret: string; appUrl: string }): PaymentProvider {
  return {
    name: "mock",

    async createSession(r: SessionRequest): Promise<SessionResult> {
      return {
        providerRef: `mock_${r.paymentId}`,
        // The page is part of the app. It holds no secret: the signed callback is what pays.
        redirectUrl: `${opts.appUrl.replace(/\/+$/, "")}/${r.locale}/checkout/mock-gateway/${r.paymentId}`,
      };
    },

    parseWebhook({ rawBody, headers }: WebhookInput): WebhookParse {
      const given = headers.get(MOCK_SIGNATURE_HEADER) ?? "";
      const expected = signMockBody(rawBody, opts.authSecret);
      const a = Buffer.from(expected, "utf8");
      const b = Buffer.from(given.trim().toLowerCase(), "utf8");
      if (a.length !== b.length || !timingSafeEqual(a, b))
        return { ok: false, reason: "bad_signature" };
      let json: unknown;
      try {
        json = JSON.parse(rawBody);
      } catch {
        return { ok: false, reason: "malformed" };
      }
      const parsed = body.safeParse(json);
      if (!parsed.success) return { ok: false, reason: "malformed" };
      const event: GatewayEvent = {
        provider: "mock",
        eventId: `${parsed.data.transactionId}:${parsed.data.kind}`,
        ...parsed.data,
      };
      return { ok: true, event };
    },
  };
}
