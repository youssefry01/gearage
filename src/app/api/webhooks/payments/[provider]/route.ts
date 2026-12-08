import { policies } from "@/domain/rate-limit";
import { handle } from "@/lib/api-response";
import { logger } from "@/lib/logger";
import { providerForWebhook } from "@/server/payments";
import { limitRequest } from "@/server/security/rate-limit/http";
import { applyGatewayEvent } from "@/server/services/payment.service";

export const dynamic = "force-dynamic";
// The signature scheme uses Node's crypto.
export const runtime = "nodejs";

/** A genuine callback is a few kilobytes; anything near this is not one. */
const MAX_BODY_BYTES = 64 * 1024;

const NO_STORE = { "Cache-Control": "no-store" } as const;
const reply = (status: number) => new Response(null, { status, headers: NO_STORE });

/**
 * The gateway's server-to-server callback (M7a-1, ADR 0036). The ONLY way an order becomes paid.
 *
 *  - 404 for a gateway that is not the configured one (and for every gateway when card payment is off).
 *  - The adapter checks the signature BEFORE anything is read from the body: 401 when it is wrong or missing. The answer
 *    says nothing about why.
 *  - 400 for a body that is not a callback, 413 for an oversized one, 429 over the per-IP limit.
 *  - 200 for a genuine message that is not about a payment, and for every verified event, including a repeated one and
 *    one we refuse to act on (a wrong amount): the gateway must not retry those forever. The outcome is in the logs and
 *    the `payment_event` table, never in the response.
 *  - 5xx only when something really failed (the database is down), so the gateway retries later.
 * No CSRF or Origin check applies here: the caller is a server, authenticated by the signature, not a browser.
 */
export const POST = handle(
  async (request: Request, context: { params: Promise<{ provider: string }> }) => {
    const { provider: segment } = await context.params;
    const provider = providerForWebhook(segment);
    if (!provider) return reply(404);

    const limited = await limitRequest(request, policies.paymentWebhookIp);
    if (limited) return limited;

    const declared = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return reply(413);
    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) return reply(413);

    const parsed = provider.parseWebhook({
      rawBody,
      searchParams: new URL(request.url).searchParams,
      headers: request.headers,
    });
    if (!parsed.ok) {
      if (parsed.reason === "bad_signature") {
        logger.warn("payment_webhook_bad_signature", { provider: provider.name });
        return reply(401);
      }
      return reply(parsed.reason === "ignored" ? 200 : 400);
    }

    await applyGatewayEvent(parsed.event);
    return reply(200);
  },
);
