import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { routes, type RouteKey } from "@/config/routes";
import { DIRECT, OTHER_PAGES, SOURCE_NAMES } from "@/domain/traffic";
import { axis } from "@/features/admin/overview/axis";
import { SalesChart } from "@/features/admin/overview/sales-chart";
import { StatTile } from "@/features/admin/overview/stat-tile";
import { requireStaff } from "@/features/admin/require-staff";
import { ViewTabs } from "@/features/admin/ui/filters";
import { Card, PageHeader } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { RANGES } from "@/server/services/admin-overview.service";
import { getTraffic, type TrafficPage } from "@/server/services/traffic.service";

export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
};

/** Names with their numbers, longest bar first. The bar only repeats the number, so it is hidden from screen readers. */
function Ranking({
  rows,
  empty,
  format,
}: {
  rows: { key: string; name: React.ReactNode; count: number }[];
  empty: string;
  format: (n: number) => string;
}) {
  const most = Math.max(1, ...rows.map((r) => r.count));
  if (rows.length === 0) return <p className="text-small text-muted-foreground">{empty}</p>;
  return (
    <ol className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.key} className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words">{r.name}</span>
            <span className="font-semibold tabular-nums">{format(r.count)}</span>
          </span>
          <span aria-hidden className="bg-secondary h-1 overflow-hidden rounded-full">
            <span
              className="bg-primary block h-full rounded-full"
              style={{ width: `${Math.max(2, (r.count / most) * 100)}%` }}
            />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** How many people visit the store, from where, and what they look at (ADR 0057). */
export default async function VisitorsPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "orders", adminRoutes.visitors);
  const { days: raw } = await searchParams;
  const days = RANGES.find((r) => String(r) === raw) ?? 30;
  const o = await getTraffic(days);
  const t = await getTranslations({ locale, namespace: "Admin.visitors" });
  const ov = await getTranslations({ locale, namespace: "Admin.overview" });
  const names = await getTranslations({ locale, namespace: "Routes" });
  const crumbs = await getTranslations({ locale, namespace: "Breadcrumb" });
  const n = new Intl.NumberFormat(locale, { numberingSystem: "latn", maximumFractionDigits: 1 });
  const dayName = (style: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, {
      numberingSystem: "latn",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
      ...style,
    });
  const [long, short] = [dayName({ weekday: "short" }), dayName({})];
  const chart = o.series.map((d) => {
    const date = new Date(`${d.day}T00:00:00Z`);
    return {
      key: d.day,
      label: long.format(date),
      short: short.format(date),
      value: d.visitors,
      valueText: t("people", { count: d.visitors }),
      ordersText: t("pageViews", { count: d.views }),
      views: d.views,
    };
  });
  const pageName = ({ path, title }: TrafficPage) => {
    if (path === OTHER_PAGES) return t("otherPages");
    const key = (Object.keys(routes) as RouteKey[]).find((k) => routes[k] === path);
    const text =
      title?.[locale] ??
      (path === "/checkout"
        ? t("checkout")
        : key === "home"
          ? crumbs("home")
          : key
            ? names(key)
            : path);
    return (
      <Link href={path} className="hover:text-link underline-offset-4 hover:underline">
        <bdi>{text}</bdi>
      </Link>
    );
  };
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("body")}
        actions={
          <ViewTabs
            label={ov("range")}
            items={RANGES.map((r) => ({
              href: `${adminRoutes.visitors}?days=${r}`,
              label: ov("days", { days: r }),
              active: r === days,
            }))}
          />
        }
      />
      <dl className="grid gap-4 sm:grid-cols-3">
        {(["visitors", "views", "perVisitor"] as const).map((key) => (
          <StatTile
            key={key}
            testId={`traffic-${key}`}
            label={t(key)}
            text={n.format(o.totals[key])}
            value={o.totals[key]}
            before={o.before[key]}
            days={days}
          />
        ))}
      </dl>
      <Card title={t("chartTitle")}>
        <SalesChart
          days={chart}
          label={t("chartLabel")}
          ticks={axis(Math.max(...chart.map((d) => d.value)), 3, true).map((v) => ({
            value: v,
            text: n.format(v),
          }))}
        />
        <details className="text-small">
          <summary className="text-link hover:text-link-hover min-h-11 content-center font-semibold">
            {ov("showTable")}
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
                    {ov("day")}
                  </th>
                  <th scope="col" className="py-2 text-end">
                    {t("visitors")}
                  </th>
                  <th scope="col" className="py-2 text-end">
                    {t("views")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...chart].reverse().map((d) => (
                  <tr key={d.key} className="border-border border-t">
                    <th scope="row" className="py-2 text-start font-normal">
                      {d.label}
                    </th>
                    <td className="py-2 text-end tabular-nums">{n.format(d.value)}</td>
                    <td className="py-2 text-end tabular-nums">{n.format(d.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <Card title={t("sources")} data-testid="traffic-sources">
          <Ranking
            rows={o.sources.map((s) => ({
              key: s.key,
              count: s.count,
              name: s.key === DIRECT ? t("direct") : <bdi>{SOURCE_NAMES[s.key] ?? s.key}</bdi>,
            }))}
            empty={t("empty")}
            format={n.format}
          />
        </Card>
        <Card title={t("pages")} data-testid="traffic-pages">
          <Ranking
            rows={o.pages.map((p) => ({ key: p.path, count: p.count, name: pageName(p) }))}
            empty={t("empty")}
            format={n.format}
          />
        </Card>
        <Card title={t("searches")} data-testid="traffic-searches">
          <p className="text-small text-muted-foreground">{t("searchesHint")}</p>
          <Ranking
            rows={o.searches.map((s) => ({
              key: s.term,
              count: s.count,
              name: <bdi>{s.term}</bdi>,
            }))}
            empty={t("noSearches")}
            format={n.format}
          />
        </Card>
      </div>
    </>
  );
}
