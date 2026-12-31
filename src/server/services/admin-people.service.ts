import { z } from "zod";
import { toCsv } from "@/domain/csv";
import type { StaffActor } from "@/domain/staff";
import type { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import {
  ADMIN_PAGE_SIZE,
  pageOf,
  pagesOf,
  pickOf,
  textOf,
  type RawQuery,
} from "@/server/services/admin-order.service";
import { recordAudit } from "@/server/services/audit.service";

const window = (page: number) => ({ skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE });
const like = (q: string) => ({ contains: q, mode: "insensitive" as const });

export async function listCustomers(query: RawQuery) {
  const page = pageOf(query);
  const q = textOf(query, "q");
  const digits = q.replace(/\D/g, "").replace(/^0/, "");
  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { email: like(q) },
          { name: like(q) },
          ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
        ],
      }
    : {};
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...window(page),
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        emailVerified: true,
        createdAt: true,
        role: true,
      },
    }),
    db.user.count({ where }),
  ]);
  const spent = await db.order.groupBy({
    by: ["userId"],
    where: {
      userId: { in: rows.map((r) => r.id) },
      status: { notIn: ["CANCELLED", "RETURNED"] },
      paymentStatus: { notIn: ["AWAITING", "ABANDONED"] },
    },
    _count: { _all: true },
    _sum: { total: true },
  });
  const by = new Map(spent.map((s) => [s.userId, s]));
  return {
    q,
    page,
    total,
    pages: pagesOf(total),
    rows: rows.map((r) => ({
      ...r,
      orders: by.get(r.id)?._count._all ?? 0,
      spent: by.get(r.id)?._sum.total ?? 0,
    })),
  };
}

export async function getCustomer(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const db = getDb();
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      emailVerified: true,
      phone: true,
      locale: true,
      createdAt: true,
      marketingConsent: true,
      role: true,
      ordersBlockedAt: true,
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          rating: true,
          body: true,
          status: true,
          product: { select: { titleEn: true, titleAr: true, slug: true } },
        },
      },
    },
  });
  if (!user) return null;
  const orders = await db.order.findMany({
    where: { userId: id },
    orderBy: { placedAt: "desc" },
    take: 50,
    select: {
      id: true,
      number: true,
      status: true,
      paymentStatus: true,
      total: true,
      placedAt: true,
    },
  });
  const counted = orders.filter(
    (o) =>
      !["CANCELLED", "RETURNED"].includes(o.status) &&
      !["AWAITING", "ABANDONED"].includes(o.paymentStatus),
  );
  return {
    ...user,
    orders,
    spent: counted.reduce((n, o) => n + o.total, 0),
    bought: counted.length,
  };
}

export async function listReviews(query: RawQuery) {
  const page = pageOf(query);
  const status = pickOf(query, "status", ["PUBLISHED", "HIDDEN"] as const);
  const rating = Number(textOf(query, "rating")) || undefined;
  const where: Prisma.ReviewWhereInput = {
    ...(status ? { status } : {}),
    ...(rating && rating >= 1 && rating <= 5 ? { rating } : {}),
  };
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...window(page),
      include: {
        product: { select: { titleEn: true, titleAr: true, slug: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    db.review.count({ where }),
  ]);
  return { rows, total, page, pages: pagesOf(total), status, rating };
}

/** Hides a review from everyone but its author, or shows it again. The product's rating follows by itself (trigger). */
export async function moderateReview(
  id: string,
  status: "PUBLISHED" | "HIDDEN",
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const r = await tx.review.findUnique({
      where: { id },
      include: { product: { select: { titleEn: true, slug: true } } },
    });
    if (!r) throw new AppError("NOT_FOUND", "No such review");
    if (r.status === status) return;
    await tx.review.update({ where: { id }, data: { status, moderatedAt: now } });
    await recordAudit(
      tx,
      actor,
      {
        action: status === "HIDDEN" ? "review.hidden" : "review.shown",
        entityType: "review",
        entityId: id,
        label: r.product.titleEn,
        details: { rating: r.rating },
      },
      now,
    );
  });
}

export async function listMessages(query: RawQuery) {
  const page = pageOf(query);
  const status = pickOf(query, "status", ["NEW", "OPEN", "CLOSED"] as const);
  const where: Prisma.ContactMessageWhereInput = status
    ? { status }
    : { status: { not: "CLOSED" } };
  const db = getDb();
  const [rows, total] = await Promise.all([
    db.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, ...window(page) }),
    db.contactMessage.count({ where }),
  ]);
  return { rows, total, page, pages: pagesOf(total), status };
}
export const getMessage = (number: number) =>
  Number.isInteger(number) && number > 0 && number < 2_000_000_000
    ? getDb().contactMessage.findUnique({ where: { number } })
    : null;

export async function updateMessage(
  number: number,
  change: { status: "NEW" | "OPEN" | "CLOSED"; staffNote: string | null },
  actor: StaffActor,
  now = new Date(),
) {
  await getDb().$transaction(async (tx) => {
    const m = await tx.contactMessage.findUnique({ where: { number } });
    if (!m) throw new AppError("NOT_FOUND", "No such message");
    await tx.contactMessage.update({ where: { number }, data: { ...change, updatedAt: now } });
    await recordAudit(
      tx,
      actor,
      {
        action: "message.updated",
        entityType: "message",
        entityId: m.id,
        label: `#${number}`,
        details: { status: change.status },
      },
      now,
    );
  });
}

export async function listSubscribers(query: RawQuery) {
  const page = pageOf(query);
  const db = getDb();
  const [rows, total, counts] = await Promise.all([
    db.newsletterSubscriber.findMany({
      where: { status: "CONFIRMED" },
      orderBy: { confirmedAt: "desc" },
      ...window(page),
      select: { id: true, email: true, locale: true, confirmedAt: true },
    }),
    db.newsletterSubscriber.count({ where: { status: "CONFIRMED" } }),
    db.user.count({ where: { marketingConsent: true, emailVerified: true } }),
  ]);
  return { rows, total, page, pages: pagesOf(total), accounts: counts };
}

/** Everyone who agreed to marketing email: confirmed subscribers and accounts that turned it on. Audited: it is personal data. */
export async function exportSubscribers(actor: StaffActor, now = new Date()): Promise<string> {
  const db = getDb();
  const [subs, users] = await Promise.all([
    db.newsletterSubscriber.findMany({ where: { status: "CONFIRMED" }, orderBy: { email: "asc" } }),
    db.user.findMany({
      where: { marketingConsent: true, emailVerified: true },
      orderBy: { email: "asc" },
      select: { email: true, locale: true, marketingConsentAt: true },
    }),
  ]);
  const all = new Map<string, readonly string[]>([
    ...subs.map(
      (s) =>
        [s.email, [s.email, s.locale, "newsletter", s.confirmedAt?.toISOString() ?? ""]] as const,
    ),
    ...users.map(
      (u) =>
        [
          u.email,
          [u.email, u.locale, "account", u.marketingConsentAt?.toISOString() ?? ""],
        ] as const,
    ),
  ]);
  await db.$transaction((tx) =>
    recordAudit(
      tx,
      actor,
      {
        action: "newsletter.exported",
        entityType: "newsletter",
        entityId: "export",
        label: String(all.size),
      },
      now,
    ),
  );
  return toCsv(["email", "language", "source", "agreed_at"], [...all.values()]);
}
