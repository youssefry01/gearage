import * as repo from "@/server/repositories/admin-overview.repository";
import { listOrders } from "@/server/repositories/admin-order.repository";
import { listStock } from "@/server/repositories/admin-stock.repository";
import { cache } from "react";

/** Numbers beside the navigation links: what is waiting for somebody. */
export const getWaitingCounts = cache(() => repo.waitingCounts());

const DAY = 86_400_000;
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

/** The dashboard: a period next to the one before it, so every number has something to be compared with. */
export async function getOverview(days: Range, now = new Date()) {
  const from = new Date(now.getTime() - (days - 1) * DAY);
  const before = new Date(from.getTime() - days * DAY);
  const [series, previous, top, waiting, refundsDue, customers, customersBefore, latest, low] =
    await Promise.all([
      repo.salesByDay(from, days),
      repo.salesByDay(before, days),
      repo.topProducts(from, 6),
      getWaitingCounts(),
      repo.countRefundsDue(),
      repo.countNewCustomers(from),
      repo.countNewCustomers(before),
      listOrders({}, { skip: 0, take: 6 }),
      listStock({}, { skip: 0, take: 6 }),
    ]);
  const sum = (rows: repo.DayRow[]) =>
    rows.reduce((a, r) => ({ revenue: a.revenue + r.revenue, orders: a.orders + r.orders }), {
      revenue: 0,
      orders: 0,
    });
  const current = sum(series);
  const last = sum(previous);
  return {
    series,
    top,
    waiting,
    refundsDue,
    latest: latest.rows,
    low: low.rows,
    totals: {
      revenue: { value: current.revenue, before: last.revenue },
      orders: { value: current.orders, before: last.orders },
      average: {
        value: current.orders ? Math.round(current.revenue / current.orders) : 0,
        before: last.orders ? Math.round(last.revenue / last.orders) : 0,
      },
      customers: { value: customers, before: Math.max(0, customersBefore - customers) },
    },
  };
}
