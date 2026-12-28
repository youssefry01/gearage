import { handle } from "@/lib/api-response";
import { requireAdminRequest } from "@/server/auth/admin-request";
import { exportSubscribers } from "@/server/services/admin-people.service";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  const staff = await requireAdminRequest(request, "settings");
  return new Response(await exportSubscribers(staff.actor), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "private, no-store",
    },
  });
});
