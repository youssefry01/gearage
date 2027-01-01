import { policies } from "@/domain/rate-limit";
import { handle, ok } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { getSession } from "@/server/auth/session";
import { limitRequest } from "@/server/security/rate-limit/http";
import { getOrderStamp } from "@/server/services/live.service";

export const dynamic = "force-dynamic";

/** Whether one order changed, for its owner only: anybody else's order is the same 404 as one that does not exist (ADR 0067). */
export const GET = handle(
  async (request: Request, { params }: { params: Promise<{ orderId: string }> }) => {
    const limited = await limitRequest(request, policies.changes);
    if (limited) return limited;
    const session = await getSession();
    if (!session) throw new AppError("UNAUTHENTICATED", "Please sign in.");
    const stamp = await getOrderStamp(session.user.id, (await params).orderId);
    return ok({ stamp }, { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
  },
);
