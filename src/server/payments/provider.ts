import type { Locale } from "@/i18n/locales";
import type { GatewayEvent, PaymentProviderName } from "@/domain/payment";

/**
 * The one door to a card gateway (ADR 0036). Nothing outside `src/server/payments/` knows a gateway's field names,
 * URLs or signature scheme: an adapter turns a payment into a hosted-page link, and a raw callback into a `GatewayEvent`
 * ONLY after proving it came from the gateway. Adding Kashier or another gateway later means one new adapter.
 *
 * No card data passes through our servers: the shopper types the card on the gateway's own page.
 */
export type SessionRequest = {
  /** Our id for this attempt; the gateway echoes it so a callback can be matched. */
  paymentId: string;
  /** The number the shopper quotes; shown on the gateway page as the description. */
  orderNumber: number;
  /** Piastres. */
  amount: number;
  locale: Locale;
  /** The gateway stops accepting payment after this many seconds (never past our stock hold). */
  expiresInSeconds: number;
  customer: { name: string; email: string; phone: string };
  /** Where the browser comes back to (never trusted: the page re-reads the order). */
  returnUrl: string;
  /** Where the gateway posts the server-to-server callback. */
  notifyUrl: string;
};

export type SessionResult = {
  /** The gateway's id for the attempt; stored so callbacks find it. */
  providerRef: string;
  /** Where to send the shopper's browser. Contains a one-time session secret: never stored, never logged. */
  redirectUrl: string;
};

export type WebhookInput = {
  rawBody: string;
  searchParams: URLSearchParams;
  headers: Headers;
};

export type WebhookParse =
  | { ok: true; event: GatewayEvent }
  /** `bad_signature`: not from the gateway (401). `malformed`: signed or unsigned nonsense (400). `ignored`: a genuine message that is not about a payment (200). */
  | { ok: false; reason: "bad_signature" | "malformed" | "ignored" };

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  createSession(request: SessionRequest): Promise<SessionResult>;
  /** Verifies the signature FIRST, then reads the event. Never throws on bad input. */
  parseWebhook(input: WebhookInput): WebhookParse;
}
