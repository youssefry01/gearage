import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

type Db = Prisma.TransactionClient | ReturnType<typeof getDb>;
type Tx = Prisma.TransactionClient;

export type ProductFilter = {
  q?: string;
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
  type?: "PHYSICAL" | "BUNDLE" | "GIFT_CARD";
  categoryPath?: string;
};

const whereOf = (f: ProductFilter): Prisma.ProductWhereInput => ({
  deletedAt: null,
  ...(f.status ? { status: f.status } : {}),
  ...(f.type ? { type: f.type } : {}),
  ...(f.categoryPath
    ? {
        category: {
          OR: [{ path: f.categoryPath }, { path: { startsWith: `${f.categoryPath}/` } }],
        },
      }
    : {}),
  ...(f.q
    ? {
        OR: (["titleEn", "titleAr", "sku", "mpn", "ean", "slug"] as const).map((k) => ({
          [k]: { contains: f.q, mode: "insensitive" as const },
        })),
      }
    : {}),
});

export async function listProducts(
  filter: ProductFilter,
  page: { skip: number; take: number },
  db: Db = getDb(),
) {
  const where = whereOf(filter);
  const [rows, total] = await Promise.all([
    db.product.findMany({
      where,
      ...page,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        type: true,
        status: true,
        ordersPaused: true,
        sku: true,
        titleEn: true,
        titleAr: true,
        price: true,
        compareAtPrice: true,
        cost: true,
        unitsSold: true,
        category: { select: { nameEn: true, nameAr: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { storageKey: true } },
      },
    }),
    db.product.count({ where }),
  ]);
  return { rows, total };
}

/** Selling price of each product as the shop computes it (a discounted bundle has no stored price). */
export async function effectivePrices(
  ids: readonly string[],
  db: Db = getDb(),
): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map();
  const rows = await db.$queryRaw<{ id: string; price: number | null }[]>`
    SELECT "productId" AS id, "effectivePrice"::int AS price FROM "product_pricing" WHERE "productId" = ANY(${[...ids]}::uuid[])`;
  return new Map(rows.flatMap((r) => (r.price === null ? [] : [[r.id, r.price] as const])));
}

export const findProduct = (id: string, db: Db = getDb()) =>
  db.product.findFirst({
    where: { id, deletedAt: null },
    include: {
      category: { select: { path: true } },
      images: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
      showcaseBlocks: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
      tags: { select: { tagId: true } },
      bundleItems: { orderBy: { sortOrder: "asc" }, select: { componentId: true, quantity: true } },
      usedInBundles: {
        select: { bundle: { select: { id: true, titleEn: true, titleAr: true, deletedAt: true } } },
      },
      inventory: { select: { onHand: true } },
      priceHistory: {
        orderBy: { changedAt: "desc" },
        take: 12,
        select: { id: true, price: true, compareAtPrice: true, changedAt: true },
      },
    },
  });

/** Physical products for the bundle builder: what a part costs, sells for, and what the compatibility rules read. */
export const listParts = (db: Db = getDb()) =>
  db.product.findMany({
    where: { type: "PHYSICAL", deletedAt: null, status: { not: "ARCHIVED" } },
    orderBy: { titleEn: "asc" },
    select: {
      id: true,
      titleEn: true,
      titleAr: true,
      sku: true,
      price: true,
      cost: true,
      specs: true,
      category: { select: { path: true } },
      inventory: { select: { onHand: true } },
    },
  });

export const listCategories = (db: Db = getDb()) =>
  db.category.findMany({
    orderBy: [{ path: "asc" }],
    include: { _count: { select: { products: { where: { deletedAt: null } }, children: true } } },
  });
export const listBrands = (db: Db = getDb()) =>
  db.brand.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: { _count: { select: { products: { where: { deletedAt: null } } } } },
  });
export const listTags = (db: Db = getDb()) =>
  db.tag.findMany({
    orderBy: { nameEn: "asc" },
    include: { _count: { select: { products: true } } },
  });

export async function saveProduct(
  id: string | null,
  data: Prisma.ProductUncheckedCreateInput,
  tx: Tx,
) {
  return id ? tx.product.update({ where: { id }, data }) : tx.product.create({ data });
}
export async function replaceTags(productId: string, tagIds: readonly string[], tx: Tx) {
  await tx.productTag.deleteMany({ where: { productId } });
  if (tagIds.length > 0)
    await tx.productTag.createMany({ data: tagIds.map((tagId) => ({ productId, tagId })) });
}
export async function replaceBundleItems(
  bundleId: string,
  items: readonly { componentId: string; quantity: number }[],
  tx: Tx,
) {
  await tx.bundleItem.deleteMany({ where: { bundleId } });
  if (items.length > 0)
    await tx.bundleItem.createMany({
      data: items.map((i, sortOrder) => ({ bundleId, ...i, sortOrder })),
    });
}
/** True when another live product already uses the value (the database has the same rule as a partial unique index). */
export async function isTaken(
  field: "slug" | "sku" | "ean",
  value: string,
  exceptId: string | null,
  db: Db = getDb(),
) {
  return (
    (await db.product.count({
      where: { [field]: value, deletedAt: null, ...(exceptId ? { id: { not: exceptId } } : {}) },
    })) > 0
  );
}
