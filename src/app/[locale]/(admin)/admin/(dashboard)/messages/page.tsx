import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { PageLinks } from "@/components/layout/page-links";
import { pageHref, ViewTabs } from "@/features/admin/ui/filters";
import { Badge, Cell, DataTable, EmptyState, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listMessages } from "@/server/services/admin-people.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function MessagesPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "messages", adminRoutes.messages);
  const { rows, total, page, pages, status } = await listMessages(await searchParams);
  const t = await getTranslations({ locale, namespace: "Admin.messages" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <ViewTabs
            label={t("status")}
            items={[
              { href: adminRoutes.messages, label: t("inbox"), active: !status },
              {
                href: `${adminRoutes.messages}?status=CLOSED`,
                label: t("statuses.CLOSED"),
                active: status === "CLOSED",
              },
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
            { key: "n", label: "#" },
            { key: "f", label: t("from") },
            { key: "t", label: t("topic") },
            { key: "d", label: t("when") },
            { key: "s", label: t("status") },
          ]}
        >
          {rows.map((m) => (
            <tr key={m.id} data-testid="message-row">
              <Cell>
                <Link href={adminRoutes.message(m.number)} className={rowLink}>
                  {m.number}
                </Link>
              </Cell>
              <Cell>
                <bdi className="font-medium">{m.name}</bdi>
                <span className="text-muted-foreground block max-w-md truncate" dir="auto">
                  {m.body}
                </span>
              </Cell>
              <Cell>{t(`topics.${m.topic}`)}</Cell>
              <Cell className="whitespace-nowrap">{formatDateTime(m.createdAt, locale)}</Cell>
              <Cell>
                <Badge
                  tone={m.status === "NEW" ? "brand" : m.status === "OPEN" ? "warn" : "neutral"}
                >
                  {t(`statuses.${m.status}`)}
                </Badge>
              </Cell>
            </tr>
          ))}
        </DataTable>
      )}
      <PageLinks
        page={page}
        pages={pages}
        href={pageHref(adminRoutes.messages, { status })}
        nofollow
      />
    </>
  );
}
