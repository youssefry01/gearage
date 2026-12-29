import { z } from "zod";
import { handle, ok } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { requireAdminRequest } from "@/server/auth/admin-request";
import { addImage, storeUpload } from "@/server/services/admin-product.service";
import { refreshCatalog } from "@/server/services/revalidate";
import { MAX_IMAGE_BYTES } from "@/server/storage/images";
import { publicImageUrl } from "@/server/storage/public-url";

export const dynamic = "force-dynamic";

const scopes = z.enum(["products", "showcase"]);

/** One picture per request. `products` also attaches it to the product; `showcase` only stores it and says where it is. */
export const POST = handle(async (request: Request) => {
  const staff = await requireAdminRequest(request, "catalog");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES + 10_000)
    throw new AppError("BAD_REQUEST", "Too large", { details: { issue: "image_size" } });
  const form = await request.formData();
  const file = form.get("file");
  const scope = scopes.safeParse(form.get("scope"));
  if (!(file instanceof File) || !scope.success) throw new AppError("BAD_REQUEST", "No file");
  if (file.size > MAX_IMAGE_BYTES)
    throw new AppError("BAD_REQUEST", "Too large", { details: { issue: "image_size" } });
  const stored = await storeUpload(scope.data, new Uint8Array(await file.arrayBuffer()));
  if (scope.data === "products") {
    const productId = z.uuid().safeParse(form.get("productId"));
    if (!productId.success) throw new AppError("BAD_REQUEST", "No product");
    await addImage(productId.data, stored, staff.actor);
    refreshCatalog();
  }
  return ok({ ...stored, url: publicImageUrl(stored.key) });
});
