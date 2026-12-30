import type { CodeProblemStatus, GiftCodeStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import type { Tx } from "@/server/repositories/inventory.repository";

/**
 * Gift card codes and the reports about them (ADR 0059). Every query of a shopper is scoped by their account. `sealed` is
 * selected only where one code is about to be shown.
 */
type Db = Tx | ReturnType<typeof getDb>;

export type NewCode = {
  id: string;
  productId: string;
  reference: string;
  sealed: string;
  fingerprint: string;
  hint: string;
  addedById: string;
};

/** Sold in the order of the list: codes go out oldest first, so each one is a millisecond younger than the one before. */
export const insertCodes = (tx: Tx, rows: readonly NewCode[], now: Date) =>
  tx.giftCode.createMany({
    data: rows.map((r, i) => ({
      ...r,
      createdAt: new Date(now.getTime() + i),
      updatedAt: now,
    })),
  });

export const knownFingerprints = (fingerprints: readonly string[], db: Db = getDb()) =>
  db.giftCode.findMany({
    where: { fingerprint: { in: [...fingerprints] } },
    select: { fingerprint: true },
  });

export const knownReferences = (
  productId: string,
  references: readonly string[],
  db: Db = getDb(),
) =>
  db.giftCode.findMany({
    where: { productId, reference: { in: [...references] } },
    select: { reference: true },
  });

/** The oldest free codes, locked. The caller already holds the product's stock row, so nobody else can take them. */
export async function takeFree(tx: Tx, productId: string, count: number): Promise<string[]> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "gift_code"
     WHERE "productId" = ${productId}::uuid AND "status" = 'AVAILABLE'
     ORDER BY "createdAt", "id" LIMIT ${count} FOR UPDATE`;
  return rows.map((r) => r.id);
}

export const markSold = (tx: Tx, ids: readonly string[], orderItemId: string, now: Date) =>
  tx.giftCode.updateMany({
    where: { id: { in: [...ids] }, status: "AVAILABLE" },
    data: { status: "SOLD", orderItemId, soldAt: now, updatedAt: now },
  });

/** The codes of an order that was never delivered go back on sale. */
export const releaseOfOrder = (tx: Tx, orderId: string, now: Date) =>
  tx.giftCode.updateMany({
    where: { status: "SOLD", firstViewedAt: null, orderItem: { orderId } },
    data: { status: "AVAILABLE", orderItemId: null, soldAt: null, updatedAt: now },
  });

export const giftLines = (tx: Tx, orderId: string) =>
  tx.orderItem.findMany({
    where: { orderId, type: "GIFT_CARD" },
    orderBy: { productId: "asc" },
    select: { id: true, productId: true, quantity: true },
  });

/** Gift cards this person ordered since then, not counting orders that were closed. */
export async function unitsOrderedSince(userId: string, since: Date, db: Db): Promise<number> {
  const sum = await db.orderItem.aggregate({
    _sum: { quantity: true },
    where: {
      type: "GIFT_CARD",
      order: { userId, placedAt: { gt: since }, status: { not: "CANCELLED" } },
    },
  });
  return sum._sum.quantity ?? 0;
}

const problemSelect = {
  id: true,
  number: true,
  reason: true,
  status: true,
  reply: true,
  refundAmount: true,
  createdAt: true,
  closedAt: true,
} as const;

/** As they were handed over: the codes of one order are sold in the same moment, so their own age decides. */
const OLDEST_FIRST = [
  { soldAt: "asc" },
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.GiftCodeOrderByWithRelationInput[];

/** What the buyer's order page needs. No code and no hint of one that was not opened yet. */
export const codesOfOrder = (userId: string, orderId: string) =>
  getDb().giftCode.findMany({
    where: { status: "SOLD", orderItem: { orderId, order: { userId, status: "DELIVERED" } } },
    orderBy: OLDEST_FIRST,
    select: {
      id: true,
      orderItemId: true,
      firstViewedAt: true,
      problems: { orderBy: { number: "desc" }, take: 1, select: problemSelect },
      replaces: { select: { number: true } },
    },
  });

/** One code of a delivered order of this person, locked, with what is needed to open it. */
export async function lockCodeOfUser(tx: Tx, userId: string, codeId: string) {
  const rows = await tx.$queryRaw<
    { id: string; sealed: string; firstViewedAt: Date | null; orderId: string; number: number }[]
  >`
    SELECT c."id", c."sealed", c."firstViewedAt", o."id" AS "orderId", o."number"
      FROM "gift_code" c
      JOIN "order_item" i ON i."id" = c."orderItemId"
      JOIN "customer_order" o ON o."id" = i."orderId"
     WHERE c."id" = ${codeId}::uuid AND c."status" = 'SOLD'
       AND o."userId" = ${userId}::uuid AND o."status" = 'DELIVERED'
       FOR UPDATE OF c`;
  return rows[0] ?? null;
}

export const recordView = (tx: Tx, id: string, first: boolean, now: Date) =>
  tx.giftCode.update({
    where: { id },
    data: {
      viewCount: { increment: 1 },
      ...(first ? { firstViewedAt: now } : {}),
      updatedAt: now,
    },
  });

export const insertProblem = (
  tx: Tx,
  data: Pick<
    Prisma.CodeProblemUncheckedCreateInput,
    "codeId" | "orderId" | "userId" | "reason" | "details" | "videoUrl"
  >,
  now: Date,
) =>
  tx.codeProblem.create({
    data: { ...data, createdAt: now, updatedAt: now },
    select: { id: true, number: true },
  });

export const openProblemOfCode = (tx: Tx, codeId: string) =>
  tx.codeProblem.findFirst({
    where: { codeId, status: { in: ["OPEN", "WAITING"] } },
    select: { id: true, number: true },
  });

// --- Staff -----------------------------------------------------------------------------------------------------------

export type CodeFilter = {
  productId?: string;
  status?: GiftCodeStatus;
  /** Part of a reference, the last characters of a code, or an order number. */
  q?: string;
};

const whereCodes = (f: CodeFilter): Prisma.GiftCodeWhereInput => ({
  ...(f.productId ? { productId: f.productId } : {}),
  ...(f.status ? { status: f.status } : {}),
  ...(f.q
    ? {
        OR: [
          { reference: { contains: f.q, mode: "insensitive" } },
          { hint: { equals: f.q, mode: "insensitive" } },
          ...(/^\d{1,9}$/.test(f.q) ? [{ orderItem: { order: { number: Number(f.q) } } }] : []),
        ],
      }
    : {}),
});

/** The codes of one order as staff see them: by reference, never the code. */
export const codesForStaff = (orderId: string) =>
  getDb().giftCode.findMany({
    where: { orderItem: { orderId } },
    orderBy: OLDEST_FIRST,
    select: {
      id: true,
      orderItemId: true,
      reference: true,
      hint: true,
      firstViewedAt: true,
      viewCount: true,
      problems: { orderBy: { number: "desc" }, select: { number: true, status: true } },
    },
  });

export async function listCodes(f: CodeFilter, page: { skip: number; take: number }) {
  const where = whereCodes(f);
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.giftCode.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...page,
      select: {
        id: true,
        reference: true,
        hint: true,
        status: true,
        soldAt: true,
        firstViewedAt: true,
        withdrawnReason: true,
        createdAt: true,
        product: { select: { id: true, titleEn: true, titleAr: true } },
        orderItem: { select: { order: { select: { number: true } } } },
      },
    }),
    db.giftCode.count({ where }),
  ]);
  return { rows, total };
}

/** Free, sold and withdrawn codes per gift card, the ones that run out first. */
export function codeCounts(productId: string | null = null) {
  return getDb().$queryRaw<
    {
      id: string;
      titleEn: string;
      titleAr: string;
      status: string;
      lowStockThreshold: number;
      free: number;
      sold: number;
      withdrawn: number;
    }[]
  >`
    SELECT p."id", p."titleEn", p."titleAr", p."status"::text AS "status", p."lowStockThreshold",
           COUNT(*) FILTER (WHERE c."status" = 'AVAILABLE')::int AS "free",
           COUNT(*) FILTER (WHERE c."status" = 'SOLD')::int AS "sold",
           COUNT(*) FILTER (WHERE c."status" = 'WITHDRAWN')::int AS "withdrawn"
      FROM "product" p LEFT JOIN "gift_code" c ON c."productId" = p."id"
     WHERE p."type" = 'GIFT_CARD' AND p."deletedAt" IS NULL
       AND (${productId}::uuid IS NULL OR p."id" = ${productId}::uuid)
     GROUP BY p."id" ORDER BY "free", p."titleEn"`;
}

export async function lockCode(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT 1 FROM "gift_code" WHERE "id" = ${id}::uuid FOR UPDATE`;
  return tx.giftCode.findUnique({
    where: { id },
    include: {
      product: { select: { titleEn: true } },
      orderItem: { select: { order: { select: { number: true } } } },
    },
  });
}

export const withdraw = (tx: Tx, id: string, reason: string, now: Date) =>
  tx.giftCode.update({
    where: { id },
    data: { status: "WITHDRAWN", withdrawnReason: reason, updatedAt: now },
  });

export async function listProblems(open: boolean, page: { skip: number; take: number }) {
  const where: Prisma.CodeProblemWhereInput = open ? { status: { in: ["OPEN", "WAITING"] } } : {};
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.codeProblem.findMany({
      where,
      orderBy: { number: open ? "asc" : "desc" },
      ...page,
      select: {
        number: true,
        reason: true,
        status: true,
        createdAt: true,
        order: { select: { number: true, customerName: true } },
        code: { select: { product: { select: { titleEn: true, titleAr: true } } } },
      },
    }),
    db.codeProblem.count({ where }),
  ]);
  return { rows, total };
}

export const countOpenProblems = () => getDb().codeProblem.count({ where: { status: "OPEN" } });

export const findProblem = (number: number, db: Db = getDb()) =>
  db.codeProblem.findUnique({
    where: { number },
    include: {
      order: {
        select: {
          id: true,
          number: true,
          userId: true,
          status: true,
          locale: true,
          customerName: true,
          customerEmail: true,
          customerPhone: true,
          paymentMethod: true,
          placedAt: true,
        },
      },
      code: {
        select: {
          id: true,
          reference: true,
          hint: true,
          soldAt: true,
          firstViewedAt: true,
          viewCount: true,
          productId: true,
          product: { select: { id: true, titleEn: true, titleAr: true } },
          orderItem: {
            select: {
              id: true,
              quantity: true,
              lineTotal: true,
              codes: { orderBy: OLDEST_FIRST, select: { id: true } },
            },
          },
        },
      },
      replacement: { select: { reference: true, hint: true } },
    },
  });

export async function lockProblem(tx: Tx, number: number) {
  await tx.$queryRaw`SELECT 1 FROM "code_problem" WHERE "number" = ${number} FOR UPDATE`;
  return findProblem(number, tx);
}

export const updateProblem = (
  tx: Tx,
  id: string,
  data: {
    status: CodeProblemStatus;
    reply: string | null;
    replacementId?: string;
    refundAmount?: number;
    closedAt?: Date;
  },
  now: Date,
) => tx.codeProblem.update({ where: { id }, data: { ...data, updatedAt: now } });
