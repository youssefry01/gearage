import { nativeNameOf, localeOr } from "@/i18n/locales";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { PageLinks } from "@/components/layout/page-links";
import { buttonStyles } from "@/components/ui/button";
import { pageHref } from "@/features/admin/ui/filters";
import { Cell, DataTable, EmptyState, PageHeader } from "@/features/admin/ui/kit";
import { formatDate } from "@/lib/format-datetime";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listSubscribers } from "@/server/services/admin-people.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function NewsletterPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "settings", adminRoutes.subscribers);
  const { rows, total, page, pages, accounts } = await listSubscribers(await searchParams);
  const t = await getTranslations({ locale, namespace: "Admin.newsletter" });
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("body", { subscribers: total, accounts })}
        actions={
          <a
            href="/api/admin/newsletter.csv"
            download
            className={buttonStyles({ variant: "secondary" })}
          >
            {t("export")}
          </a>
        }
      />
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <DataTable
          label={t("title")}
          head={[
            { key: "e", label: t("email") },
            { key: "l", label: t("language") },
            { key: "d", label: t("confirmed") },
          ]}
        >
          {rows.map((r) => (
            <tr key={r.id}>
              <Cell>
                <bdi dir="ltr">{r.email}</bdi>
              </Cell>
              <Cell>{nativeNameOf(localeOr(r.locale))}</Cell>
              <Cell>{r.confirmedAt ? formatDate(r.confirmedAt, locale) : ""}</Cell>
            </tr>
          ))}
        </DataTable>
      )}
      <PageLinks page={page} pages={pages} href={pageHref(adminRoutes.subscribers, {})} nofollow />
    </>
  );
}
