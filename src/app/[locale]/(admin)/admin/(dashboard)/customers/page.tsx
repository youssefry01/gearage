import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { PageLinks } from "@/components/layout/page-links";
import { formatPrice } from "@/domain/money";
import { FilterBar, pageHref } from "@/features/admin/ui/filters";
import { Badge, Cell, DataTable, EmptyState, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listCustomers } from "@/server/services/admin-people.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function CustomersPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "customers", adminRoutes.customers);
  const { rows, total, page, pages, q } = await listCustomers(await searchParams);
  const t = await getTranslations({ locale, namespace: "Admin.customers" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader title={t("title")} description={c("results", { count: total })} />
      <FilterBar q={q} searchLabel={t("search")} reset={q ? adminRoutes.customers : null} />
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <DataTable
          label={t("title")}
          head={[
            { key: "n", label: t("name") },
            { key: "e", label: t("email") },
            { key: "j", label: t("joined") },
            { key: "o", label: t("orders"), end: true },
            { key: "s", label: t("spent"), end: true },
          ]}
        >
          {rows.map((r) => (
            <tr key={r.id}>
              <Cell>
                <Link href={adminRoutes.customer(r.id)} className={rowLink}>
                  <bdi>
                    {r.firstName} {r.lastName}
                  </bdi>
                </Link>
              </Cell>
              <Cell>
                <bdi dir="ltr">{r.email}</bdi>
                {r.emailVerified ? null : (
                  <>
                    {" "}
                    <Badge tone="warn">{t("unverified")}</Badge>
                  </>
                )}
              </Cell>
              <Cell className="whitespace-nowrap">{formatDate(r.createdAt, locale)}</Cell>
              <Cell end>{r.orders}</Cell>
              <Cell end className="whitespace-nowrap">
                {formatPrice(r.spent, locale)}
              </Cell>
            </tr>
          ))}
        </DataTable>
      )}
      <PageLinks page={page} pages={pages} href={pageHref(adminRoutes.customers, { q })} nofollow />
    </>
  );
}
