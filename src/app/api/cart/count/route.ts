import { policies } from "@/domain/rate-limit";
import { handle, ok } from "@/lib/api-response";
import { getSession } from "@/server/auth/session";
import { hasSessionCookie } from "@/server/auth/session-cookie";
import { limitRequest } from "@/server/security/rate-limit/http";
import { getCartUnits } from "@/server/services/cart.service";

export const dynamic = "force-dynamic";

const PRIVATE = { "Cache-Control": "private, no-store", Vary: "Cookie" } as const;

/**
 * Units in the signed-in cart, for the header badge (one indexed statement). A visitor without a session cookie gets
 * `null` at once, with no limiter hit and no database read; the browser then counts its own guest cart. Per-IP rate
 * limited, fail open.
 */
export const GET = handle(async (request: Request) => {
  if (!hasSessionCookie(request.headers.get("cookie"))) {
    return ok<{ units: number | null }>({ units: null }, { headers: PRIVATE });
  }
  const limited = await limitRequest(request, policies.cartRead);
  if (limited) return limited;
  const session = await getSession();
  return ok<{ units: number | null }>(
    { units: session ? await getCartUnits(session.user.id) : null },
    { headers: PRIVATE },
  );
});
