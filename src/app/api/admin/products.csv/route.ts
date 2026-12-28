import { handle } from "@/lib/api-response";
import { requireAdminRequest } from "@/server/auth/admin-request";
import { exportProducts } from "@/server/services/admin-product.service";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  await requireAdminRequest(request, "catalog.import");
  return new Response(await exportProducts(), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="products-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "private, no-store",
    },
  });
});
