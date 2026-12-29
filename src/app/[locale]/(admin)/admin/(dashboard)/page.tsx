import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { formatPrice } from "@/domain/money";
import { SalesChart } from "@/features/admin/overview/sales-chart";
import { requireStaff } from "@/features/admin/require-staff";
import { ORDER_TONE } from "@/features/admin/tones";
import { ViewTabs } from "@/features/admin/ui/filters";
import { Badge, Card, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import { getOverview, RANGES, type Range } from "@/server/services/admin-overview.service";
import { getOrderingSettings } from "@/server/services/store-settings.service";

export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
};

/** Round steps for the axis: 0, then three even marks at or above the largest value. */
function axis(max: number): number[] {
  if (max <= 0) return [0, 100_00];
  const rough = max / 3;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s * 3 >= max) ?? 10 * pow;
  return [0, step, step * 2, step * 3];
}

export default async function OverviewPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "orders", adminRoutes.home);
  const { days: raw } = await searchParams;
  const days: Range = RANGES.find((r) => String(r) === raw) ?? 30;
  const [o, ordering] = await Promise.all([getOverview(days), getOrderingSettings()]);
  const t = await getTranslations({ locale, namespace: "Admin.overview" });
  const st = await getTranslations({ locale, namespace: "Admin.orderStatus" });
  const n = new Intl.NumberFormat(locale, { numberingSystem: "latn" });
  const compact = new Intl.NumberFormat(locale, {
    numberingSystem: "latn",
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const dayLong = new Intl.DateTimeFormat(locale, {
    numberingSystem: "latn",
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const dayShort = new Intl.DateTimeFormat(locale, {
    numberingSystem: "latn",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const title = (p: { titleEn: string; titleAr: string }) =>
    locale === "ar" ? p.titleAr : p.titleEn;

  const tiles = [
    { key: "revenue", ...o.totals.revenue, text: formatPrice(o.totals.revenue.value, locale) },
    { key: "orders", ...o.totals.orders, text: n.format(o.totals.orders.value) },
    { key: "average", ...o.totals.average, text: formatPrice(o.totals.average.value, locale) },
    { key: "customers", ...o.totals.customers, text: n.format(o.totals.customers.value) },
  ] as const;
  const waiting = [
    {
      show: o.waiting.orders,
      text: t("newOrders", { count: o.waiting.orders }),
      href: `${adminRoutes.orders}?status=PENDING`,
    },
    {
      show: o.waiting.returns,
      text: t("openReturns", { count: o.waiting.returns }),
      href: adminRoutes.returns,
    },
    {
      show: o.refundsDue,
      text: t("refunds", { count: o.refundsDue }),
      href: `${adminRoutes.orders}?payment=refund_due`,
    },
    {
      show: o.waiting.messages,
      text: t("newMessages", { count: o.waiting.messages }),
      href: adminRoutes.messages,
    },
    {
      show: o.waiting.inventory,
      text: t("lowStock", { count: o.waiting.inventory }),
      href: `${adminRoutes.inventory}?view=low`,
    },
  ].filter((w) => w.show > 0);
  const ticks = axis(Math.max(...o.series.map((d) => d.revenue)));
  const chart = o.series.map((d) => {
    const date = new Date(`${d.day}T00:00:00Z`);
    return {
      key: d.day,
      label: dayLong.format(date),
      short: dayShort.format(date),
      value: d.revenue,
      valueText: formatPrice(d.revenue, locale),
      ordersText: `${n.format(d.orders)} ${t("orders")}`,
    };
  });

  return (
    <>
      <PageHeader
        title={t("title")}
        actions={
          <ViewTabs
            label={t("range")}
            items={RANGES.map((r) => ({
              href: `${adminRoutes.home}?days=${r}`,
              label: t("days", { days: r }),
              active: r === days,
            }))}
          />
        }
      />
      {ordering.paused ? (
        <p
          role="status"
          className="border-warning text-warning rounded-control border p-3 font-medium"
          data-testid="admin-orders-paused"
        >
          {t("ordersPaused")}
        </p>
      ) : null}
      <Card title={t("needsYou")} data-testid="admin-waiting">
        {waiting.length === 0 ? (
          <p className="text-small text-muted-foreground">{t("allClear")}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {waiting.map((w) => (
              <li key={w.href}>
                <Link
                  href={w.href}
                  className="bg-secondary text-secondary-foreground hover:bg-accent text-small inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium"
                >
                  {w.text}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => {
          const change =
            tile.before > 0 ? Math.round(((tile.value - tile.before) / tile.before) * 100) : null;
          const Icon =
            change === null || change === 0 ? null : change > 0 ? ArrowUpRight : ArrowDownRight;
          return (
            <div
              key={tile.key}
              className="border-border bg-card rounded-panel flex flex-col gap-1 border p-5"
              data-testid={`tile-${tile.key}`}
            >
              <dt className="text-small text-muted-foreground font-medium">{t(tile.key)}</dt>
              <dd className="text-heading font-semibold tabular-nums">{tile.text}</dd>
              <dd
                className={`text-small flex items-start gap-1 ${change === null || change === 0 ? "text-muted-foreground" : change > 0 ? "text-success" : "text-danger"}`}
              >
                {Icon ? <Icon aria-hidden className="mt-0.5 size-4 shrink-0" /> : null}
                {change === null
                  ? t("noBefore")
                  : change === 0
                    ? t("same", { days })
                    : t(change > 0 ? "up" : "down", { percent: n.format(Math.abs(change)), days })}
              </dd>
            </div>
          );
        })}
      </dl>
      <Card title={t("chartTitle")}>
        <SalesChart
          days={chart}
          label={t("chartLabel")}
          ticks={ticks.map((v) => ({ value: v, text: compact.format(v / 100) }))}
        />
        <details className="text-small">
          <summary className="text-link hover:text-link-hover min-h-11 content-center font-semibold">
            {t("showTable")}
          </summary>
          <div
            className="max-h-80 overflow-auto"
            tabIndex={0}
            role="region"
            aria-label={t("chartTitle")}
          >
            <table className="w-full">
              <thead>
                <tr className="text-muted-foreground">
                  <th scope="col" className="py-2 text-start">
                    {t("day")}
                  </th>
                  <th scope="col" className="py-2 text-end">
                    {t("orders")}
                  </th>
                  <th scope="col" className="py-2 text-end">
                    {t("revenue")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...chart].reverse().map((d, i) => (
                  <tr key={d.key} className="border-border border-t">
                    <th scope="row" className="py-2 text-start font-normal">
                      {d.label}
                    </th>
                    <td className="py-2 text-end tabular-nums">
                      {n.format([...o.series].reverse()[i]!.orders)}
                    </td>
                    <td className="py-2 text-end tabular-nums">{d.valueText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card
          title={t("latest")}
          actions={
            <Link href={adminRoutes.orders} className={rowLink}>
              {t("orders")}
            </Link>
          }
        >
          <ul className="divide-border divide-y">
            {o.latest.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-x-3 py-2">
                <span className="flex flex-col">
                  <Link href={adminRoutes.order(r.number)} className={rowLink}>
                    {r.number}
                  </Link>
                  <span className="text-small text-muted-foreground">
                    <bdi>{r.customerName}</bdi> · {formatDateTime(r.placedAt, locale)}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1 pt-2.5">
                  <span className="font-semibold tabular-nums">{formatPrice(r.total, locale)}</span>
                  <Badge tone={ORDER_TONE[r.status]}>{st(r.status)}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t("top")}>
          {o.top.length === 0 ? (
            <p className="text-small text-muted-foreground">{t("noSales")}</p>
          ) : (
            <ol className="divide-border divide-y">
              {o.top.map((p, i) => (
                <li
                  key={p.productId ?? i}
                  className="flex items-baseline justify-between gap-3 py-2.5"
                >
                  <span className="min-w-0">
                    <bdi>{title(p)}</bdi>{" "}
                    <span className="text-small text-muted-foreground block">
                      {t("units", { count: p.units })}
                    </span>
                  </span>
                  <span className="font-semibold whitespace-nowrap tabular-nums">
                    {formatPrice(p.revenue, locale)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card
          title={t("lowest")}
          actions={
            <Link href={adminRoutes.inventory} className={rowLink}>
              {(await getTranslations({ locale, namespace: "Admin.nav" }))("inventory")}
            </Link>
          }
        >
          <ul className="divide-border divide-y">
            {o.low.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-1">
                <Link
                  href={adminRoutes.inventoryItem(p.id)}
                  className="hover:text-link min-h-11 min-w-0 content-center"
                >
                  <bdi>{title(p)}</bdi>
                </Link>
                <Badge
                  tone={
                    p.available <= 0
                      ? "bad"
                      : p.available <= p.lowStockThreshold
                        ? "warn"
                        : "neutral"
                  }
                >
                  {n.format(p.available)}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
