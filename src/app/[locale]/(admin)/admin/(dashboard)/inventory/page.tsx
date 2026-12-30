import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { PageLinks } from "@/components/layout/page-links";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { FilterBar, pageHref, ViewTabs } from "@/features/admin/ui/filters";
import { Badge, Cell, DataTable, EmptyState, PageHeader } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import type { RawQuery } from "@/server/services/admin-order.service";
import { listStock } from "@/server/services/admin-stock.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

export default async function InventoryPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "inventory", adminRoutes.inventory);
  const { rows, total, page, pages, view, q } = await listStock(await searchParams);
  const t = await getTranslations({ locale, namespace: "Admin.stock" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader
        title={t("title")}
        description={c("results", { count: total })}
        actions={
          <ViewTabs
            label={t("state")}
            items={[
              { href: adminRoutes.inventory, label: c("all"), active: !view },
              {
                href: `${adminRoutes.inventory}?view=low`,
                label: t("low"),
                active: view === "low",
              },
              {
                href: `${adminRoutes.inventory}?view=out`,
                label: t("out"),
                active: view === "out",
              },
            ]}
          />
        }
      />
      <FilterBar
        q={q ?? ""}
        searchLabel={t("search")}
        reset={q ? pageHref(adminRoutes.inventory, { view })(1) : null}
        hidden={{ view }}
      />
      {rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <DataTable
          label={t("title")}
          head={[
            { key: "p", label: t("product") },
            { key: "s", label: t("state") },
            { key: "h", label: t("onHand"), end: true },
            { key: "r", label: t("reserved"), end: true },
            { key: "a", label: t("available"), end: true },
          ]}
        >
          {rows.map((r) => (
            <tr key={r.id} data-testid="stock-row">
              <Cell>
                <Link
                  href={adminRoutes.inventoryItem(r.id)}
                  className="text-link hover:text-link-hover flex min-h-11 flex-col justify-center font-semibold underline-offset-4 hover:underline"
                >
                  <bdi>{columnIn(r, "title", locale)}</bdi>
                  <bdi
                    dir="ltr"
                    translate="no"
                    className="text-muted-foreground text-start font-normal"
                  >
                    {r.sku}
                  </bdi>
                </Link>
              </Cell>
              <Cell>
                <Badge
                  tone={
                    r.ordersPaused || r.available <= 0
                      ? "bad"
                      : r.available <= r.lowStockThreshold
                        ? "warn"
                        : "good"
                  }
                >
                  {t(
                    r.ordersPaused
                      ? "paused"
                      : r.available <= 0
                        ? "out"
                        : r.available <= r.lowStockThreshold
                          ? "low"
                          : "ok",
                  )}
                </Badge>
              </Cell>
              <Cell end>{r.onHand}</Cell>
              <Cell end>{r.ordersPaused ? "–" : r.onHand - r.available}</Cell>
              <Cell end className="font-bold">
                {r.available}
              </Cell>
            </tr>
          ))}
        </DataTable>
      )}
      <PageLinks
        page={page}
        pages={pages}
        href={pageHref(adminRoutes.inventory, { q, view })}
        nofollow
      />
    </>
  );
}
