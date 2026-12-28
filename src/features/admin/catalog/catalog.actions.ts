"use server";

import { z } from "zod";
import { requiredText } from "@/domain/admin-input";
import { PRODUCT_STATUSES } from "@/domain/catalog";
import { productSchema, showcaseSchema } from "@/domain/product-admin";
import { staffAction } from "@/server/actions/client";
import * as products from "@/server/services/admin-product.service";
import * as taxonomy from "@/server/services/admin-taxonomy.service";
import { refreshCatalog } from "@/server/services/revalidate";

const id = z.uuid();
const done = () => {
  refreshCatalog();
  return { ok: true };
};

export const saveProductAction = staffAction("catalog")
  .inputSchema(productSchema)
  .action(async ({ parsedInput, ctx }) => {
    const saved = await products.saveProduct(parsedInput, ctx.staff.actor);
    refreshCatalog();
    return saved;
  });
export const bulkEditAction = staffAction("catalog")
  .inputSchema(
    z.object({
      ids: z.array(id).min(1, "pick_some").max(200),
      change: z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("status"), status: z.enum(PRODUCT_STATUSES) }),
        z.object({
          kind: z.literal("price"),
          percent: z
            .number({ error: "number" })
            .min(-90, "number")
            .max(200, "number")
            .refine((n) => n !== 0, "number"),
        }),
      ]),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const result = await products.bulkEdit(parsedInput, ctx.staff.actor);
    refreshCatalog();
    return result;
  });
export const deleteProductAction = staffAction("catalog")
  .inputSchema(z.object({ id }))
  .action(async ({ parsedInput, ctx }) => {
    await products.deleteProduct(parsedInput.id, ctx.staff.actor);
    return done();
  });
export const saveImagesAction = staffAction("catalog")
  .inputSchema(
    z.object({
      productId: id,
      images: z.array(z.object({ id, altEn: requiredText(200), altAr: requiredText(200) })).max(12),
    }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    await products.saveImages(i.productId, i.images, ctx.staff.actor);
    return done();
  });
export const saveShowcaseAction = staffAction("catalog")
  .inputSchema(showcaseSchema)
  .action(async ({ parsedInput, ctx }) => {
    await products.saveShowcase(parsedInput, ctx.staff.actor);
    return done();
  });
export const arrangeShowcaseAction = staffAction("catalog")
  .inputSchema(z.object({ productId: id, ids: z.array(id).max(30) }))
  .action(async ({ parsedInput: i, ctx }) => {
    await products.arrangeShowcase(i.productId, i.ids, ctx.staff.actor);
    return done();
  });
export const importProductsAction = staffAction("catalog.import")
  .inputSchema(
    z.object({ text: z.string().min(1, "required").max(900_000, "too_long"), apply: z.boolean() }),
  )
  .action(async ({ parsedInput: i, ctx }) => {
    const plan = await products.importProducts(i.text, i.apply, ctx.staff.actor);
    if (i.apply && plan.errors.length === 0) refreshCatalog();
    return plan;
  });

export const saveCategoryAction = staffAction("catalog")
  .inputSchema(taxonomy.categorySchema)
  .action(async ({ parsedInput, ctx }) => {
    await taxonomy.saveCategory(parsedInput, ctx.staff.actor);
    return done();
  });
export const saveBrandAction = staffAction("catalog")
  .inputSchema(taxonomy.brandSchema)
  .action(async ({ parsedInput, ctx }) => {
    await taxonomy.saveBrand(parsedInput, ctx.staff.actor);
    return done();
  });
export const saveTagAction = staffAction("catalog")
  .inputSchema(taxonomy.tagSchema)
  .action(async ({ parsedInput, ctx }) => {
    await taxonomy.saveTag(parsedInput, ctx.staff.actor);
    return done();
  });
export const deleteTaxonomyAction = staffAction("catalog")
  .inputSchema(z.object({ kind: z.enum(["category", "brand", "tag"]), id }))
  .action(async ({ parsedInput: i, ctx }) => {
    await taxonomy.deleteTaxonomy(i.kind, i.id, ctx.staff.actor);
    return done();
  });
