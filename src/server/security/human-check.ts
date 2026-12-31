import { z } from "zod";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 4000;
const answer = z.object({ success: z.boolean(), "error-codes": z.array(z.string()).optional() });

/** The public key for the browser, or null when the check is not set up. */
export const humanCheckKey = (): string | null => getEnv().TURNSTILE_SITE_KEY ?? null;

/**
 * Asks Cloudflare Turnstile whether a person filled in the form (ADR 0063). True when the check is not set up. Also true when
 * Cloudflare does not answer: the store's own limits still hold, and an outage elsewhere must not close the door to customers.
 * Nothing about the visitor is sent except the token, which works once.
 */
export async function isHuman(
  token: string | undefined,
  deps: { fetch?: typeof fetch } = {},
): Promise<boolean> {
  const secret = getEnv().TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const response = await (deps.fetch ?? fetch)(VERIFY, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Turnstile answered ${response.status}`);
    const result = answer.parse(await response.json());
    // A wrong secret is our mistake, not the visitor's.
    if (result["error-codes"]?.some((code) => code.includes("secret")))
      throw new Error("Turnstile does not accept TURNSTILE_SECRET_KEY");
    return result.success;
  } catch (err) {
    logger.error("human_check_unavailable", { err });
    return true;
  }
}
