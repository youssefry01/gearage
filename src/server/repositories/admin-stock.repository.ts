import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

type Db = Prisma.TransactionClient | ReturnType<typeof getDb>;

export type StockRow = {
  id: string;
  sku: string;
  titleEn: string;
  titleAr: string;
  status: string;
  onHand: number;
  available: number;
  ordersPaused: boolean;
  lowStockThreshold: number;
  cost: number | null;
};

/** Stock of every physical product (or gift card, whose stock is its free codes), the lowest first. Availability comes from the same view the shop sells from. */
export async function listStock(
  filter: { q?: string; view?: "low" | "out"; type?: "PHYSICAL" | "GIFT_CARD" },
  page: { skip: number; take: number },
  db: Db = getDb(),
): Promise<{ rows: StockRow[]; total: number }> {
  const like = filter.q ? `%${filter.q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const where = Prisma.sql`
    p."type"::text = ${filter.type ?? "PHYSICAL"} AND p."deletedAt" IS NULL AND p."status" <> 'ARCHIVED'
    ${like ? Prisma.sql`AND (p."titleEn" ILIKE ${like} OR p."titleAr" ILIKE ${like} OR p."sku" ILIKE ${like} OR p."mpn" ILIKE ${like} OR p."ean" ILIKE ${like})` : Prisma.empty}
    ${filter.view === "out" ? Prisma.sql`AND COALESCE(a."available", 0) <= 0` : Prisma.empty}
    ${filter.view === "low" ? Prisma.sql`AND COALESCE(a."available", 0) > 0 AND COALESCE(a."available", 0) <= p."lowStockThreshold"` : Prisma.empty}`;
  const from = Prisma.sql`FROM "product" p
    LEFT JOIN "inventory" i ON i."productId" = p."id"
    LEFT JOIN "product_availability" a ON a."productId" = p."id"`;
  const [rows, count] = await Promise.all([
    db.$queryRaw<StockRow[]>`
      SELECT p."id", p."sku", p."titleEn", p."titleAr", p."status"::text AS "status", COALESCE(i."onHand", 0)::int AS "onHand",
             COALESCE(a."available", 0)::int AS "available", p."ordersPaused", p."lowStockThreshold", p."cost"
      ${from} WHERE ${where} ORDER BY COALESCE(a."available", 0), p."titleEn" LIMIT ${page.take} OFFSET ${page.skip}`,
    db.$queryRaw<{ n: number }[]>`SELECT COUNT(*)::int AS n ${from} WHERE ${where}`,
  ]);
  return { rows, total: count[0]?.n ?? 0 };
}

export const findStockItem = (id: string, db: Db = getDb()) =>
  db.product.findFirst({
    where: { id, type: "PHYSICAL", deletedAt: null },
    select: {
      id: true,
      sku: true,
      titleEn: true,
      titleAr: true,
      lowStockThreshold: true,
      cost: true,
      slug: true,
      inventory: { select: { onHand: true } },
      adjustments: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 100,
        select: {
          id: true,
          delta: true,
          onHandAfter: true,
          reason: true,
          note: true,
          actorId: true,
          createdAt: true,
          order: { select: { number: true } },
        },
      },
    },
  });
