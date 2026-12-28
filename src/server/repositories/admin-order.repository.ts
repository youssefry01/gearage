import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

type Db = Prisma.TransactionClient | ReturnType<typeof getDb>;

export type OrderFilter = {
  q?: string;
  status?: OrderStatus;
  payment?: "unpaid" | "paid" | "refund_due";
  method?: "COD" | "CARD";
};

function whereOf({ q, status, payment, method }: OrderFilter): Prisma.OrderWhereInput {
  const text = q?.trim();
  const digits = text?.replace(/[\s+-]/g, "") ?? "";
  return {
    ...(status ? { status } : {}),
    ...(method ? { paymentMethod: method } : {}),
    ...(payment === "paid" ? { paymentStatus: "PAID" } : {}),
    ...(payment === "refund_due" ? { paymentStatus: "REFUND_DUE" } : {}),
    ...(payment === "unpaid" ? { paymentStatus: { in: ["UNPAID", "AWAITING"] } } : {}),
    ...(text
      ? {
          OR: [
            ...(/^#?\d{1,9}$/.test(text) ? [{ number: Number(text.replace("#", "")) }] : []),
            ...(/^\d{4,}$/.test(digits)
              ? [
                  { customerPhone: { contains: digits.replace(/^0/, "") } },
                  { trackingNumber: { contains: digits } },
                ]
              : []),
            { customerEmail: { contains: text, mode: "insensitive" as const } },
            { customerName: { contains: text, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
}

const listSelect = {
  id: true,
  number: true,
  status: true,
  paymentMethod: true,
  paymentStatus: true,
  customerName: true,
  shipGovernorate: true,
  total: true,
  placedAt: true,
  _count: { select: { items: true } },
} as const;

export async function listOrders(
  filter: OrderFilter,
  page: { skip: number; take: number },
  db: Db = getDb(),
) {
  const where = whereOf(filter);
  const [rows, total] = await Promise.all([
    db.order.findMany({
      where,
      select: listSelect,
      orderBy: [{ placedAt: "desc" }, { id: "desc" }],
      ...page,
    }),
    db.order.count({ where }),
  ]);
  return { rows, total };
}

export const countByStatus = async (db: Db = getDb()) =>
  Object.fromEntries(
    (await db.order.groupBy({ by: ["status"], _count: { _all: true } })).map((r) => [
      r.status,
      r._count._all,
    ]),
  ) as Partial<Record<OrderStatus, number>>;

export const findOrderByNumber = (number: number, db: Db = getDb()) =>
  db.order.findUnique({
    where: { number },
    include: {
      items: {
        orderBy: { sortOrder: "asc" },
        include: { components: { orderBy: { sortOrder: "asc" } } },
      },
      events: { orderBy: { createdAt: "asc" } },
      payments: {
        orderBy: { createdAt: "asc" },
        select: { id: true, provider: true, status: true, amount: true, createdAt: true },
      },
      returns: {
        orderBy: { number: "asc" },
        include: {
          items: {
            include: { component: { select: { titleEn: true, titleAr: true, sku: true } } },
          },
          creditNote: { select: { number: true } },
        },
      },
      refunds: { orderBy: { createdAt: "asc" } },
      staffNotes: { orderBy: { createdAt: "asc" } },
      invoice: { select: { number: true } },
    },
  });

/** Names for the people in the order's history. Accounts that are gone are simply not in the map. */
export async function namesOf(
  ids: readonly string[],
  db: Db = getDb(),
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const rows = await db.user.findMany({
    where: { id: { in: [...ids] } },
    select: { id: true, firstName: true, lastName: true },
  });
  return new Map(rows.map((r) => [r.id, `${r.firstName} ${r.lastName}`.trim()]));
}

export const insertNote = (
  tx: Prisma.TransactionClient,
  note: { orderId: string; authorId: string; authorLabel: string; body: string; createdAt: Date },
) => tx.orderNote.create({ data: note });

export async function listReturns(
  open: boolean,
  page: { skip: number; take: number },
  db: Db = getDb(),
) {
  const where: Prisma.ReturnRequestWhereInput = open
    ? { status: { in: ["REQUESTED", "APPROVED"] } }
    : {};
  const [rows, total] = await Promise.all([
    db.returnRequest.findMany({
      where,
      orderBy: [{ createdAt: open ? "asc" : "desc" }],
      ...page,
      select: {
        number: true,
        status: true,
        reason: true,
        itemsRefund: true,
        shippingRefund: true,
        createdAt: true,
        order: { select: { number: true, customerName: true, paymentMethod: true } },
      },
    }),
    db.returnRequest.count({ where }),
  ]);
  return { rows, total };
}
