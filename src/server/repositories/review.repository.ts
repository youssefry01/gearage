import type { Locale } from "@/i18n/locales";
import { Prisma } from "@/generated/prisma/client";
import type { RatingDistribution, ReviewSort } from "@/domain/review";
import { getDb } from "@/server/db";

/**
 * Review reads and writes (ADR 0039). The list is ONE statement (author, helpful count and the verified-purchase flag
 * are computed in it), so a page of reviews never costs a query per row.
 */

export type ReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  language: string;
  createdAt: Date;
  editedAt: Date | null;
  firstName: string;
  lastName: string;
  helpfulCount: number;
  verifiedPurchase: boolean;
  total: number;
};

const ORDER: Record<ReviewSort, Prisma.Sql> = {
  helpful: Prisma.sql`"helpfulCount" DESC, r."createdAt" DESC, r."id" DESC`,
  newest: Prisma.sql`r."createdAt" DESC, r."id" DESC`,
  highest: Prisma.sql`r."rating" DESC, "helpfulCount" DESC, r."createdAt" DESC, r."id" DESC`,
  lowest: Prisma.sql`r."rating" ASC, "helpfulCount" DESC, r."createdAt" DESC, r."id" DESC`,
};

/**
 * An order that reached this person with the product in it, by itself or as a part of a bundle. Read from the orders each
 * time, so a cancelled or returned order stops counting by itself.
 */
const received = (userId: Prisma.Sql, productId: Prisma.Sql) => Prisma.sql`
  (EXISTS (SELECT 1 FROM "customer_order" o JOIN "order_item" oi ON oi."orderId" = o."id"
            WHERE o."userId" = ${userId} AND o."status" = 'DELIVERED' AND oi."productId" = ${productId})
   OR EXISTS (SELECT 1 FROM "customer_order" o JOIN "order_item" oi ON oi."orderId" = o."id"
                JOIN "order_item_component" oc ON oc."orderItemId" = oi."id"
               WHERE o."userId" = ${userId} AND o."status" = 'DELIVERED' AND oc."productId" = ${productId}))`;

export async function hasReceived(productId: string, userId: string): Promise<boolean> {
  const [row] = await getDb().$queryRaw<{ yes: boolean }[]>(
    Prisma.sql`SELECT ${received(Prisma.sql`${userId}::uuid`, Prisma.sql`${productId}::uuid`)} AS "yes"`,
  );
  return row?.yes === true;
}

/** The reviews of a product this person marked as helpful. */
export const votedReviewIds = async (productId: string, userId: string): Promise<string[]> =>
  (
    await getDb().reviewVote.findMany({
      where: { userId, review: { productId } },
      select: { reviewId: true },
    })
  ).map((v) => v.reviewId);

export async function listPublished(input: {
  productId: string;
  sort: ReviewSort;
  limit: number;
  offset: number;
}): Promise<ReviewRow[]> {
  const rows = await getDb().$queryRaw<ReviewRow[]>(Prisma.sql`
    SELECT r."id", r."rating", r."title", r."body", r."language", r."createdAt", r."editedAt",
           u."firstName", u."lastName",
           COALESCE(v."c", 0)::int AS "helpfulCount",
           ${received(Prisma.sql`r."userId"`, Prisma.sql`r."productId"`)} AS "verifiedPurchase",
           count(*) OVER ()::int AS "total"
      FROM "review" r
      JOIN "user" u ON u."id" = r."userId"
      LEFT JOIN (SELECT rv."reviewId", count(*) AS "c" FROM "review_vote" rv
                   JOIN "review" r2 ON r2."id" = rv."reviewId" WHERE r2."productId" = ${input.productId}::uuid
                  GROUP BY rv."reviewId") v ON v."reviewId" = r."id"
     WHERE r."productId" = ${input.productId}::uuid AND r."status" = 'PUBLISHED'
     ORDER BY ${ORDER[input.sort]}
     LIMIT ${input.limit} OFFSET ${input.offset}`);
  return rows;
}

/** Stars -> number of PUBLISHED reviews, for the rating summary bars. */
export async function distribution(productId: string): Promise<RatingDistribution> {
  const rows = await getDb().$queryRaw<{ rating: number; n: number }[]>`
    SELECT "rating", count(*)::int AS "n" FROM "review"
     WHERE "productId" = ${productId}::uuid AND "status" = 'PUBLISHED' GROUP BY "rating"`;
  const out = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of rows)
    if (r.rating >= 1 && r.rating <= 5) out[r.rating as 1 | 2 | 3 | 4 | 5] = r.n;
  return out;
}

export type OwnReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  status: "PUBLISHED" | "HIDDEN";
  createdAt: Date;
  editedAt: Date | null;
};

const ownSelect = {
  id: true,
  rating: true,
  title: true,
  body: true,
  status: true,
  createdAt: true,
  editedAt: true,
} as const;

export const findOwn = (productId: string, userId: string): Promise<OwnReviewRow | null> =>
  getDb().review.findUnique({
    where: { productId_userId: { productId, userId } },
    select: ownSelect,
  });

/** A product that can take reviews: active and not deleted. */
export const findReviewableProduct = (productId: string) =>
  getDb().product.findFirst({
    where: { id: productId, status: "ACTIVE", deletedAt: null },
    select: { id: true, slug: true },
  });

export async function create(input: {
  productId: string;
  userId: string;
  rating: number;
  title: string | null;
  body: string;
  language: Locale;
  now: Date;
}): Promise<OwnReviewRow> {
  const { now, ...data } = input;
  return getDb().review.create({
    data: { ...data, createdAt: now, updatedAt: now },
    select: ownSelect,
  });
}

export const update = (
  id: string,
  userId: string,
  data: { rating: number; title: string | null; body: string; language: Locale; now: Date },
) =>
  getDb().review.updateMany({
    where: { id, userId },
    data: {
      rating: data.rating,
      title: data.title,
      body: data.body,
      language: data.language,
      updatedAt: data.now,
      editedAt: data.now,
    },
  });

/** Deletes it if it is theirs. The product's address, or null when there was nothing to delete. */
export async function removeOwn(id: string, userId: string): Promise<string | null> {
  const own = await getDb().review.findFirst({
    where: { id, userId },
    select: { product: { select: { slug: true } } },
  });
  if (!own) return null;
  const { count } = await getDb().review.deleteMany({ where: { id, userId } });
  return count > 0 ? own.product.slug : null;
}

export const findForVote = (reviewId: string) =>
  getDb().review.findUnique({
    where: { id: reviewId },
    select: { id: true, userId: true, status: true, productId: true },
  });

export const addVote = (reviewId: string, userId: string, now: Date) =>
  getDb().reviewVote.createMany({
    data: [{ reviewId, userId, createdAt: now }],
    skipDuplicates: true,
  });

export const removeVote = (reviewId: string, userId: string) =>
  getDb().reviewVote.deleteMany({ where: { reviewId, userId } });

export const countVotes = (reviewId: string) => getDb().reviewVote.count({ where: { reviewId } });

export type MyReviewRow = OwnReviewRow & {
  product: {
    slug: string;
    titleEn: string;
    titleAr: string;
    status: string;
    deletedAt: Date | null;
  };
};

export const listByUser = (userId: string, limit: number, offset: number): Promise<MyReviewRow[]> =>
  getDb().review.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    skip: offset,
    select: {
      ...ownSelect,
      product: {
        select: { slug: true, titleEn: true, titleAr: true, status: true, deletedAt: true },
      },
    },
  });

export const countByUser = (userId: string) => getDb().review.count({ where: { userId } });
