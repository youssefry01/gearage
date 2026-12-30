import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

type Tx = Prisma.TransactionClient;

/** Answered questions of a product, the newest answer first. */
export const listAnswered = (productId: string, take: number) =>
  getDb().productQuestion.findMany({
    where: { productId, hidden: false, answer: { not: null } },
    orderBy: [{ answeredAt: "desc" }, { id: "desc" }],
    take,
    select: {
      id: true,
      question: true,
      answer: true,
      answeredAt: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

/** The product when a shopper may see it, for asking about it. */
export const findVisibleProduct = (tx: Tx, id: string) =>
  tx.product.findFirst({
    where: { id, status: "ACTIVE", deletedAt: null, category: { isActive: true } },
    select: { titleEn: true },
  });

export const countWaiting = (tx: Tx, userId: string) =>
  tx.productQuestion.count({ where: { userId, answer: null, hidden: false } });

export const insertQuestion = (
  tx: Tx,
  data: { productId: string; userId: string; locale: string; question: string },
  now: Date,
) =>
  tx.productQuestion.create({
    data: { ...data, createdAt: now, updatedAt: now },
    select: { number: true },
  });

export async function listForStaff(waiting: boolean, page: { skip: number; take: number }) {
  const where: Prisma.ProductQuestionWhereInput = waiting ? { answer: null, hidden: false } : {};
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.productQuestion.findMany({
      where,
      orderBy: { createdAt: waiting ? "asc" : "desc" },
      ...page,
      select: {
        id: true,
        number: true,
        question: true,
        answer: true,
        hidden: true,
        createdAt: true,
        user: { select: { id: true, firstName: true, lastName: true } },
        product: { select: { slug: true, titleEn: true, titleAr: true } },
      },
    }),
    db.productQuestion.count({ where }),
  ]);
  return { rows, total };
}

export const findForStaff = (tx: Tx, id: string) =>
  tx.productQuestion.findUnique({
    where: { id },
    include: {
      product: { select: { id: true, slug: true, titleEn: true, titleAr: true } },
      user: { select: { email: true } },
    },
  });

export const updateQuestion = (
  tx: Tx,
  id: string,
  data: { answer?: string; answeredAt?: Date; answeredById?: string; hidden?: boolean },
  now: Date,
) => tx.productQuestion.update({ where: { id }, data: { ...data, updatedAt: now } });
