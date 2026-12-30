import { getDb } from "@/server/db";

export type DayRow = { day: string; orders: number; revenue: number };

/** Sales per Cairo day: orders that were not cancelled, at their total. Days without a sale are included as zero. */
export function salesByDay(from: Date, days: number): Promise<DayRow[]> {
  return getDb().$queryRaw<DayRow[]>`
    WITH d AS (SELECT generate_series(0, ${days - 1}::int) AS n),
    cal AS (SELECT ((${from.toISOString()}::timestamptz AT TIME ZONE 'Africa/Cairo')::date + n) AS day FROM d),
    s AS (
      SELECT ("placedAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Cairo')::date AS day, COUNT(*)::int AS orders, SUM("total")::float8 AS revenue
      FROM "customer_order"
      WHERE "status" NOT IN ('CANCELLED', 'RETURNED') AND "paymentStatus" NOT IN ('AWAITING', 'ABANDONED')
        AND "placedAt" >= (${from.toISOString()}::timestamptz AT TIME ZONE 'UTC') - interval '1 day'
      GROUP BY 1)
    SELECT to_char(cal.day, 'YYYY-MM-DD') AS day, COALESCE(s.orders, 0)::int AS orders, COALESCE(s.revenue, 0)::float8 AS revenue
    FROM cal LEFT JOIN s USING (day) ORDER BY cal.day`;
}

export type TopRow = {
  productId: string | null;
  titleEn: string;
  titleAr: string;
  units: number;
  revenue: number;
};
export function topProducts(from: Date, take: number): Promise<TopRow[]> {
  return getDb().$queryRaw<TopRow[]>`
    SELECT i."productId", MAX(i."titleEn") AS "titleEn", MAX(i."titleAr") AS "titleAr", SUM(i."quantity")::int AS units, SUM(i."lineTotal")::float8 AS revenue
    FROM "order_item" i JOIN "customer_order" o ON o."id" = i."orderId"
    WHERE o."status" NOT IN ('CANCELLED', 'RETURNED') AND o."paymentStatus" NOT IN ('AWAITING', 'ABANDONED')
      AND o."placedAt" >= (${from.toISOString()}::timestamptz AT TIME ZONE 'UTC')
    GROUP BY i."productId", i."sku" ORDER BY revenue DESC LIMIT ${take}`;
}

export async function waitingCounts() {
  const db = getDb();
  const [orders, problems, questions, returns, messages, stock] = await Promise.all([
    db.order.count({
      where: {
        status: "PENDING",
        // A transfer waits for somebody to look at the account; a card payment does not.
        OR: [{ paymentStatus: { in: ["UNPAID", "PAID"] } }, { paymentMethod: "TRANSFER" }],
      },
    }),
    db.codeProblem.count({ where: { status: "OPEN" } }),
    db.productQuestion.count({ where: { answer: null, hidden: false } }),
    db.returnRequest.count({ where: { status: { in: ["REQUESTED", "APPROVED"] } } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
    db.$queryRaw<{ goods: number; cards: number }[]>`
      SELECT COUNT(*) FILTER (WHERE p."type" = 'PHYSICAL')::int AS goods,
             COUNT(*) FILTER (WHERE p."type" = 'GIFT_CARD')::int AS cards
      FROM "product" p JOIN "product_availability" a ON a."productId" = p."id"
      WHERE p."status" = 'ACTIVE' AND p."deletedAt" IS NULL AND NOT p."ordersPaused" AND a."available" <= p."lowStockThreshold"`,
  ]);
  return {
    orders,
    problems,
    questions,
    returns,
    messages,
    inventory: stock[0]?.goods ?? 0,
    codes: stock[0]?.cards ?? 0,
  };
}
export const countRefundsDue = () =>
  getDb().order.count({ where: { paymentStatus: "REFUND_DUE" } });
export const countNewCustomers = (since: Date) =>
  getDb().user.count({ where: { role: "CUSTOMER", createdAt: { gte: since } } });
