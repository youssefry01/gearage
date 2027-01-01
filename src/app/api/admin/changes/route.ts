import { policies } from "@/domain/rate-limit";
import { handle, ok } from "@/lib/api-response";
import { requireAdminRequest } from "@/server/auth/admin-request";
import { limitRequest } from "@/server/security/rate-limit/http";
import { getOrdersStamp } from "@/server/services/live.service";

export const dynamic = "force-dynamic";

/** Whether anything about orders changed, for back office pages that stay open (ADR 0067). */
export const GET = handle(async (request: Request) => {
  const limited = await limitRequest(request, policies.changes);
  if (limited) return limited;
  await requireAdminRequest(request, "orders");
  return ok(
    { stamp: await getOrdersStamp() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
