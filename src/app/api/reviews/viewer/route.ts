import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { REVIEW_GUEST, type ReviewViewer } from "@/domain/review";
import { handle, ok } from "@/lib/api-response";
import { getSession } from "@/server/auth/session";
import { hasSessionCookie } from "@/server/auth/session-cookie";
import { limitRequest } from "@/server/security/rate-limit/http";
import { getReviewViewer } from "@/server/services/review.service";

export const dynamic = "force-dynamic";

/** Per visitor and never shared: a CDN or the browser cache must not hand one person's answer to another. */
const PRIVATE = { "Cache-Control": "private, no-store", Vary: "Cookie" } as const;

/**
 * What the reviews of one product need to know about the visitor: may they write one, what they wrote, and which reviews
 * they found helpful. What the product page shows is the same for everyone (ADR 0058), so it asks after it has loaded.
 */
export const GET = handle(async (request: Request) => {
  const product = z.uuid().safeParse(new URL(request.url).searchParams.get("product"));
  if (!product.success) return new Response(null, { status: 422 });
  if (!hasSessionCookie(request.headers.get("cookie")))
    return ok<ReviewViewer>(REVIEW_GUEST, { headers: PRIVATE });
  const limited = await limitRequest(request, policies.savedRead);
  if (limited) return limited;
  const session = await getSession();
  return ok<ReviewViewer>(await getReviewViewer(product.data, session?.user ?? null), {
    headers: PRIVATE,
  });
});
