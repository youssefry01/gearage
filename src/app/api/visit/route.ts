import { z } from "zod";
import { policies } from "@/domain/rate-limit";
import { handle } from "@/lib/api-response";
import { noContent, readBeacon } from "@/server/security/beacon";
import { clientSubject } from "@/server/security/rate-limit/http";
import { recordVisit } from "@/server/services/traffic.service";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  path: z
    .string()
    .max(200)
    .regex(/^\/[a-z0-9/_-]*$/i),
  /** Only the site's name, never the address of the page on it. */
  referrer: z.string().max(200).nullable(),
});

/** Counts a page view (ADR 0057). Same answers as the product view endpoint: 204 whatever was counted. */
export const POST = handle(async (request: Request) => {
  const read = await readBeacon(request, policies.visitIp, bodySchema);
  if ("answer" in read) return read.answer;
  await recordVisit({
    ...read.data,
    ownHost: new URL(request.url).host,
    ip: clientSubject(request.headers),
    userAgent: request.headers.get("user-agent"),
  });
  return noContent();
});
