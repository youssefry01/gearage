import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { PageLinks } from "@/components/layout/page-links";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { PROBLEM_TONE } from "@/features/admin/tones";
import { pageHref, ViewTabs } from "@/features/admin/ui/filters";
import { Badge, Cell, DataTable, EmptyState, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format-datetime";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listProblems } from "@/server/services/gift-code-staff.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function CodeProblemsPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "problems", adminRoutes.problems);
  const { rows, total, page, pages, open } = await listProblems(await searchParams);
  const [t, g, c] = await Promise.all([
    getTranslations({ locale, namespace: "Admin.problems" }),
    getTranslations({ locale, namespace: "GiftCards" }),
    getTranslations({ locale, namespace: "Admin.common" }),
  ]);
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <ViewTabs
            label={t("status")}
            items={[
              { href: adminRoutes.problems, label: t("open"), active: open },
              { href: `${adminRoutes.problems}?view=all`, label: t("all"), active: !open },
            ]}
          />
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
            { key: "c", label: t("card") },
            { key: "r", label: t("reason") },
            { key: "d", label: t("reportedOn") },
            { key: "s", label: t("status") },
          ]}
        >
          {rows.map((r) => (
            <tr key={r.number}>
              <Cell>
                <Link href={adminRoutes.problem(r.number)} className={rowLink}>
                  {r.number}
                </Link>
              </Cell>
              <Cell>
                {r.order.number} <bdi className="text-muted-foreground">{r.order.customerName}</bdi>
              </Cell>
              <Cell>
                <bdi>{columnIn(r.code.product, "title", locale)}</bdi>
              </Cell>
              <Cell>{g(`reasons.${r.reason}`)}</Cell>
              <Cell className="whitespace-nowrap">{formatDate(r.createdAt, locale)}</Cell>
              <Cell>
                <Badge tone={PROBLEM_TONE[r.status]}>{t(`statuses.${r.status}`)}</Badge>
              </Cell>
            </tr>
          ))}
        </DataTable>
      )}
      <PageLinks
        page={page}
        pages={pages}
        href={pageHref(adminRoutes.problems, { view: open ? undefined : "all" })}
        nofollow
      />
    </>
  );
}
