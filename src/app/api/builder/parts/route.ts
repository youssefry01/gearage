import { z } from "zod";
import { BUILDER_ROLES } from "@/domain/pc-build";
import { policies } from "@/domain/rate-limit";
import { handle, ok } from "@/lib/api-response";
import { limitRequest } from "@/server/security/rate-limit/http";
import { listParts } from "@/server/services/builder.service";

export const dynamic = "force-dynamic";

/** The parts, or extras, of one role for the PC Builder. Public, read-only, bounded, the same for everyone, so a CDN may keep it. */
export const GET = handle(async (request: Request) => {
  const limited = await limitRequest(request, policies.productCards);
  if (limited) return limited;
  const role = z.enum(BUILDER_ROLES).parse(new URL(request.url).searchParams.get("role"));
  return ok(
    { items: await listParts(role) },
    { headers: { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300" } },
  );
});
