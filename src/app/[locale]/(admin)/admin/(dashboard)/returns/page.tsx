import { getTranslations } from "next-intl/server";
import { PageLinks } from "@/components/layout/page-links";
import { adminRoutes } from "@/config/admin-routes";
import { formatPrice } from "@/domain/money";
import { requireStaff } from "@/features/admin/require-staff";
import { RETURN_TONE } from "@/features/admin/tones";
import { pageHref, ViewTabs } from "@/features/admin/ui/filters";
import { Badge, Cell, DataTable, EmptyState, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { LiveRefresh } from "@/features/live/live-refresh";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import { getOrdersStamp } from "@/server/services/live.service";
import { listAdminReturns, type RawQuery } from "@/server/services/admin-order.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function ReturnsPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "returns", adminRoutes.returns);
  const stamp = await getOrdersStamp();
  const { rows, total, page, pages, open } = await listAdminReturns(await searchParams);
  const t = await getTranslations({ locale, namespace: "Admin.returns" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <>
            <LiveRefresh
              url="/api/admin/changes"
              stamp={stamp}
              summary={c("results", { count: total })}
            />
            <ViewTabs
              label={t("status")}
              items={[
                { href: adminRoutes.returns, label: t("open"), active: open },
                { href: `${adminRoutes.returns}?view=all`, label: t("all"), active: !open },
              ]}
            />
          </>
        }
      />
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <DataTable
          label={t("title")}
          head={[
            { key: "n", label: t("number") },
            { key: "o", label: t("order") },
            { key: "r", label: t("reason") },
            { key: "d", label: t("asked") },
            { key: "s", label: t("status") },
            { key: "m", label: t("refund"), end: true },
          ]}
        >
          {rows.map((r) => (
            <tr key={r.number}>
              <Cell className="font-semibold">{r.number}</Cell>
              <Cell>
                <Link href={adminRoutes.order(r.order.number)} className={rowLink}>
                  {r.order.number}
                </Link>{" "}
                <bdi className="text-muted-foreground">{r.order.customerName}</bdi>
              </Cell>
              <Cell>{t(`reasons.${r.reason}`)}</Cell>
              <Cell className="whitespace-nowrap">{formatDate(r.createdAt, locale)}</Cell>
              <Cell>
                <Badge tone={RETURN_TONE[r.status]}>{t(`statuses.${r.status}`)}</Badge>
              </Cell>
              <Cell end className="whitespace-nowrap">
                {formatPrice(r.itemsRefund + r.shippingRefund, locale)}
              </Cell>
            </tr>
          ))}
        </DataTable>
      )}
      <PageLinks
        page={page}
        pages={pages}
        href={pageHref(adminRoutes.returns, { view: open ? undefined : "all" })}
        nofollow
      />
    </>
  );
}
