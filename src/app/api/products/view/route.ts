import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { handle } from "@/lib/api-response";
import { catchUpAfterResponse } from "@/server/jobs/catch-up";
import { noContent, readBeacon } from "@/server/security/beacon";
import { clientSubject } from "@/server/security/rate-limit/http";
import { recordView } from "@/server/services/view.service";

export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const bodySchema = z.object({ slug: z.string().max(80).regex(SLUG) });

/**
 * Counts a product page view (ADR 0023). Always 204 for a valid request, whether or not the view was counted, so the
 * answer reveals nothing (not the dedupe, not the bot filter, not whether the slug exists). 422 for a malformed body,
 * 429 over the per-IP limit. Same-origin only: the browser sends the Origin header on this POST.
 */
export const POST = handle(async (request: Request) => {
  const read = await readBeacon(request, policies.viewIp, bodySchema);
  if ("answer" in read) return read.answer;
  catchUpAfterResponse();
  await recordView({
    slug: read.data.slug,
    ip: clientSubject(request.headers),
    userAgent: request.headers.get("user-agent"),
  });
  return noContent();
});
