import { z } from "zod";
import { optionalText, requiredText } from "@/domain/admin-input";
import { SLUG_PATTERN } from "@/domain/catalog";
import type { StaffActor } from "@/domain/staff";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import * as repo from "@/server/repositories/admin-catalog.repository";
import { recordAudit } from "@/server/services/audit.service";

const slug = requiredText(80).regex(SLUG_PATTERN, "slug");
const order = z.coerce
  .number({ error: "number" })
  .int("number")
  .min(0, "number")
  .max(10_000, "number");
const taken = () =>
  new AppError("CONFLICT", "Slug in use", { details: { field: "slug", issue: "taken" } });
const inUse = () => new AppError("CONFLICT", "In use", { details: { issue: "in_use" } });

export const categorySchema = z.object({
  id: z.uuid().nullable(),
  parentId: z.uuid().nullable(),
  slug,
  nameEn: requiredText(100),
  nameAr: requiredText(100),
  descriptionEn: optionalText(600),
  descriptionAr: optionalText(600),
  seoTitleEn: optionalText(120),
  seoTitleAr: optionalText(120),
  seoDescriptionEn: optionalText(320),
  seoDescriptionAr: optionalText(320),
  sortOrder: order,
  isActive: z.boolean(),
});
export const brandSchema = z.object({
  id: z.uuid().nullable(),
  slug,
  nameEn: requiredText(100),
  nameAr: optionalText(100),
  websiteUrl: optionalText(200).refine((v) => v === null || /^https:\/\/[^\s]+$/.test(v), "url"),
  sortOrder: order,
  isActive: z.boolean(),
});
export const tagSchema = z.object({
  id: z.uuid().nullable(),
  slug,
  nameEn: requiredText(60),
  nameAr: requiredText(60),
});

export const { listCategories, listBrands, listTags } = repo;

/** Saves a category. Its address is made of its parents' slugs, so a new slug or parent moves everything below it too. */
export async function saveCategory(
  input: z.output<typeof categorySchema>,
  actor: StaffActor,
  now = new Date(),
) {
  const { id, parentId, ...data } = input;
  await getDb().$transaction(async (tx) => {
    const current = id ? await tx.category.findUnique({ where: { id } }) : null;
    if (id && !current) throw new AppError("NOT_FOUND", "No such category");
    const parent = parentId ? await tx.category.findUnique({ where: { id: parentId } }) : null;
    if (parentId && !parent) throw new AppError("NOT_FOUND", "No such parent");
    if (
      current &&
      parent &&
      (parent.id === current.id || parent.path.startsWith(`${current.path}/`))
    )
      throw new AppError("CONFLICT", "A category cannot be inside itself", {
        details: { field: "parentId", issue: "own_child" },
      });
    const path = parent ? `${parent.path}/${data.slug}` : data.slug;
    const depth = parent ? parent.depth + 1 : 1;
    const below = current
      ? await tx.category.findMany({ where: { path: { startsWith: `${current.path}/` } } })
      : [];
    if (depth + Math.max(0, ...below.map((b) => b.depth - current!.depth)) > 3)
      throw new AppError("CONFLICT", "Three levels at most", {
        details: { field: "parentId", issue: "too_deep" },
      });
    if ((await tx.category.count({ where: { path, ...(id ? { id: { not: id } } : {}) } })) > 0)
      throw taken();
    const saved = current
      ? await tx.category.update({
          where: { id: current.id },
          data: { ...data, parentId, path, depth, updatedAt: now },
        })
      : await tx.category.create({
          data: { ...data, parentId, path, depth, createdAt: now, updatedAt: now },
        });
    if (current && current.path !== path)
      for (const b of below)
        await tx.category.update({
          where: { id: b.id },
          data: {
            path: path + b.path.slice(current.path.length),
            depth: b.depth + depth - current.depth,
          },
        });
    await recordAudit(
      tx,
      actor,
      {
        action: current ? "category.updated" : "category.created",
        entityType: "category",
        entityId: saved.id,
        label: saved.nameEn,
        details:
          current && current.path !== path ? { path: { from: current.path, to: path } } : undefined,
      },
      now,
    );
  });
}

export async function saveBrand(
  input: z.output<typeof brandSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  const { id, ...data } = input;
  await getDb().$transaction(async (tx) => {
    if (
      (await tx.brand.count({ where: { slug: data.slug, ...(id ? { id: { not: id } } : {}) } })) > 0
    )
      throw taken();
    const saved = id
      ? await tx.brand.update({ where: { id }, data: { ...data, updatedAt: now } })
      : await tx.brand.create({ data: { ...data, createdAt: now, updatedAt: now } });
    await recordAudit(
      tx,
      actor,
      {
        action: id ? "brand.updated" : "brand.created",
        entityType: "brand",
        entityId: saved.id,
        label: saved.nameEn,
      },
      now,
    );
  });
}

export async function saveTag(
  input: z.output<typeof tagSchema>,
  actor: StaffActor,
  now = new Date(),
) {
  const { id, ...data } = input;
  await getDb().$transaction(async (tx) => {
    if (
      (await tx.tag.count({ where: { slug: data.slug, ...(id ? { id: { not: id } } : {}) } })) > 0
    )
      throw taken();
    const saved = id
      ? await tx.tag.update({ where: { id }, data })
      : await tx.tag.create({ data: { ...data, createdAt: now } });
    await recordAudit(
      tx,
      actor,
      {
        action: id ? "tag.updated" : "tag.created",
        entityType: "tag",
        entityId: saved.id,
        label: saved.nameEn,
      },
      now,
    );
  });
}

/** Deletes something nothing points to. A category or brand with products, or a category with a promo code, stays. */
export async function deleteTaxonomy(
  kind: "category" | "brand" | "tag",
  id: string,
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    let label: string;
    if (kind === "category") {
      const c = await tx.category.findUnique({
        where: { id },
        include: { _count: { select: { products: true, children: true, promoCodes: true } } },
      });
      if (!c) throw new AppError("NOT_FOUND", "Not found");
      if (c._count.products + c._count.children + c._count.promoCodes > 0) throw inUse();
      label = c.nameEn;
      await tx.category.delete({ where: { id } });
    } else if (kind === "brand") {
      const b = await tx.brand.findUnique({
        where: { id },
        include: { _count: { select: { products: true } } },
      });
      if (!b) throw new AppError("NOT_FOUND", "Not found");
      if (b._count.products > 0) throw inUse();
      label = b.nameEn;
      await tx.brand.delete({ where: { id } });
    } else {
      const t = await tx.tag.findUnique({ where: { id } });
      if (!t) throw new AppError("NOT_FOUND", "Not found");
      label = t.nameEn;
      await tx.tag.delete({ where: { id } });
    }
    await recordAudit(
      tx,
      actor,
      { action: `${kind}.deleted`, entityType: kind, entityId: id, label },
      now,
    );
  });
}
