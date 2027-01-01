import { getTranslations } from "next-intl/server";
import { PageLinks } from "@/components/layout/page-links";
import { adminRoutes } from "@/config/admin-routes";
import { formatPrice } from "@/domain/money";
import { ORDER_STATUSES } from "@/domain/order";
import { BulkCancel, SelectOrder } from "@/features/admin/protection/bulk-cancel";
import { requireStaff } from "@/features/admin/require-staff";
import { ORDER_TONE, PAYMENT_TONE } from "@/features/admin/tones";
import { FilterBar, FilterSelect, pageHref, ViewTabs } from "@/features/admin/ui/filters";
import { Badge, Cell, DataTable, EmptyState, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { LiveRefresh } from "@/features/live/live-refresh";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import { getOrdersStamp } from "@/server/services/live.service";
import { listAdminOrders, type RawQuery } from "@/server/services/admin-order.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function OrdersPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "orders", adminRoutes.orders);
  const stamp = await getOrdersStamp();
  const { filter, rows, total, page, pages, counts } = await listAdminOrders(await searchParams);
  const [t, c, st, ps, o] = await Promise.all([
    getTranslations({ locale, namespace: "Admin.orders" }),
    getTranslations({ locale, namespace: "Admin.common" }),
    getTranslations({ locale, namespace: "Admin.orderStatus" }),
    getTranslations({ locale, namespace: "Admin.paymentStatus" }),
    getTranslations({ locale, namespace: "Admin.overview" }),
  ]);
  const all = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const query = { q: filter.q, status: filter.status, payment: filter.payment };
  // Fake orders are cleaned up where new ones wait.
  const waiting = filter.status === "PENDING";
  const payLater = (status: string) => status === "UNPAID" || status === "AWAITING";
  const table = (
    <DataTable
      label={t("title")}
      head={[
        ...(waiting
          ? [{ key: "x", label: <span className="sr-only">{t("selectAll")}</span> }]
          : []),
        { key: "n", label: t("number") },
        { key: "c", label: t("customer") },
        { key: "p", label: t("placed") },
        { key: "s", label: t("status") },
        { key: "m", label: t("payment") },
        { key: "t", label: t("total"), end: true },
      ]}
    >
      {rows.map((r) => (
        <tr key={r.id} className="hover:bg-accent/50" data-testid="admin-order-row">
          {waiting ? (
            <Cell>{payLater(r.paymentStatus) ? <SelectOrder number={r.number} /> : null}</Cell>
          ) : null}
          <Cell>
            <Link href={adminRoutes.order(r.number)} className={rowLink}>
              {r.number}
            </Link>
          </Cell>
          <Cell>
            <bdi>{r.customerName}</bdi>
            {waiting && r.isNew ? (
              <span className="ms-2">
                <Badge tone="neutral">{t("newCustomer")}</Badge>
              </span>
            ) : null}
          </Cell>
          <Cell className="whitespace-nowrap">{formatDateTime(r.placedAt, locale)}</Cell>
          <Cell>
            <Badge tone={ORDER_TONE[r.status]}>{st(r.status)}</Badge>
          </Cell>
          <Cell>
            <Badge tone={PAYMENT_TONE[r.paymentStatus]}>{ps(r.paymentStatus)}</Badge>
          </Cell>
          <Cell end className="font-semibold whitespace-nowrap">
            {formatPrice(r.total, locale)}
          </Cell>
        </tr>
      ))}
    </DataTable>
  );
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <LiveRefresh
            url="/api/admin/changes"
            stamp={stamp}
            summary={o("newOrders", { count: counts.PENDING ?? 0 })}
          />
        }
      />
      <ViewTabs
        label={t("status")}
        items={[
          { href: adminRoutes.orders, label: c("all"), active: !filter.status, count: all },
          ...ORDER_STATUSES.map((s) => ({
            href: `${adminRoutes.orders}?status=${s}`,
            label: st(s),
            active: filter.status === s,
            count: counts[s] ?? 0,
          })),
        ]}
      />
      <FilterBar
        q={filter.q ?? ""}
        searchLabel={t("searchLabel")}
        reset={
          filter.q || filter.payment
            ? pageHref(adminRoutes.orders, { status: filter.status })(1)
            : null
        }
        hidden={{ status: filter.status }}
      >
        <FilterSelect
          name="payment"
          label={t("payment")}
          value={filter.payment ?? ""}
          options={[
            { value: "", label: t("paymentAny") },
            { value: "unpaid", label: t("paymentUnpaid") },
            { value: "paid", label: t("paymentPaid") },
            { value: "refund_due", label: t("paymentRefund") },
          ]}
        />
      </FilterBar>
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} body={t("emptyBody")} />
      ) : waiting ? (
        <BulkCancel numbers={rows.filter((r) => payLater(r.paymentStatus)).map((r) => r.number)}>
          {table}
        </BulkCancel>
      ) : (
        table
      )}
      <PageLinks page={page} pages={pages} href={pageHref(adminRoutes.orders, query)} nofollow />
    </>
  );
}
