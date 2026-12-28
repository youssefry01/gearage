import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { PageLinks } from "@/components/layout/page-links";
import { pageHref } from "@/features/admin/ui/filters";
import { Cell, DataTable, EmptyState, PageHeader } from "@/features/admin/ui/kit";
import { formatDateTime } from "@/lib/format-datetime";
import { pageOf, type RawQuery } from "@/server/services/admin-order.service";
import { listAudit } from "@/server/services/audit.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

/** Facts as "key: value", with a change shown as "from → to". */
function describe(details: unknown): string {
  if (!details || typeof details !== "object") return "";
  return Object.entries(details)
    .map(([k, v]) => {
      const c = v as { from?: unknown; to?: unknown } | null;
      return c && typeof c === "object" && "to" in c
        ? `${k}: ${String(c.from ?? "–")} → ${String(c.to ?? "–")}`
        : `${k}: ${String(v ?? "–")}`;
    })
    .join(", ");
}

export default async function AuditPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "audit", adminRoutes.audit);
  const page = pageOf(await searchParams);
  const { rows, pages, total } = await listAudit({}, page);
  const t = await getTranslations({ locale, namespace: "Admin.audit" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader title={t("title")} description={t("body", { count: total })} />
      {rows.length === 0 ? (
        <EmptyState title={c("none")} />
      ) : (
        <DataTable
          label={t("title")}
          head={[
            { key: "w", label: t("when") },
            { key: "p", label: t("who") },
            { key: "a", label: t("what") },
            { key: "l", label: t("on") },
            { key: "d", label: t("details") },
          ]}
        >
          {rows.map((r) => (
            <tr key={r.id} className="align-top" data-testid="audit-row">
              <Cell className="whitespace-nowrap">{formatDateTime(r.createdAt, locale)}</Cell>
              <Cell>
                <bdi>{r.actorLabel.replace(/ <.*$/, "")}</bdi>
              </Cell>
              <Cell>
                <bdi dir="ltr" translate="no" className="font-mono">
                  {r.action}
                </bdi>
              </Cell>
              <Cell>
                <bdi>{r.label}</bdi>
              </Cell>
              <Cell className="text-muted-foreground max-w-md wrap-anywhere">
                <bdi dir="ltr">{describe(r.details)}</bdi>
              </Cell>
            </tr>
          ))}
        </DataTable>
      )}
      <PageLinks page={page} pages={pages} href={pageHref(adminRoutes.audit, {})} nofollow />
    </>
  );
}
