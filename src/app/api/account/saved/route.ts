import { EMPTY_SAVED, type SavedState } from "@/domain/wishlist";
import { policies } from "@/domain/rate-limit";
import { handle, ok } from "@/lib/api-response";
import { getSession } from "@/server/auth/session";
import { hasSessionCookie } from "@/server/auth/session-cookie";
import { limitRequest } from "@/server/security/rate-limit/http";
import { getSavedIds } from "@/server/services/wishlist.service";

export const dynamic = "force-dynamic";

/** Per visitor and never shared: a CDN or the browser cache must not hand one person's list to another. */
const PRIVATE = { "Cache-Control": "private, no-store", Vary: "Cookie" } as const;

/**
 * Which products the signed-in person saved and waits for (M8a-2b, ADR 0042): product ids only, at most 200 and 50, so
 * the (static, cached) product and listing pages can mark their hearts and alert buttons after load. A visitor without a
 * session cookie gets an empty answer at once, without the rate limiter or the database; the answer for a signed-in
 * person is their own and nothing else. Per-IP rate limited, fail open (ADR 0021).
 */
export const GET = handle(async (request: Request) => {
  if (!hasSessionCookie(request.headers.get("cookie"))) {
    return ok<SavedState>(EMPTY_SAVED, { headers: PRIVATE });
  }
  const limited = await limitRequest(request, policies.savedRead);
  if (limited) return limited;
  const session = await getSession();
  if (!session) return ok<SavedState>(EMPTY_SAVED, { headers: PRIVATE });
  const ids = await getSavedIds(session.user.id);
  return ok<SavedState>({ signedIn: true, ...ids }, { headers: PRIVATE });
});
