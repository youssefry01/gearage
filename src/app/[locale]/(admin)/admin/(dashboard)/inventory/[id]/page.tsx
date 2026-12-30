import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { adminRoutes } from "@/config/admin-routes";
import { requireStaff } from "@/features/admin/require-staff";
import { StockForm } from "@/features/admin/stock/stock-form";
import { Card, Cell, DataTable, Facts, PageHeader, rowLink } from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format-datetime";
import { getStockItem } from "@/server/services/admin-stock.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; id: string }> };

export default async function StockItemPage({ params }: Props) {
  const { locale: raw, id } = await params;
  const { locale } = await requireStaff(raw, "inventory", adminRoutes.inventoryItem(id));
  const item = await getStockItem(id);
  if (!item) notFound();
  const t = await getTranslations({ locale, namespace: "Admin.stock" });
  const o = await getTranslations({ locale, namespace: "Admin.order" });
  const c = await getTranslations({ locale, namespace: "Admin.common" });
  return (
    <>
      <PageHeader
        title={<bdi>{columnIn(item, "title", locale)}</bdi>}
        description={
          <bdi dir="ltr" translate="no">
            {item.sku}
          </bdi>
        }
        actions={
          <Link
            href={adminRoutes.product(item.id)}
            className={buttonStyles({ variant: "secondary" })}
          >
            {c("edit")}
          </Link>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card title={t("title")}>
            <Facts
              rows={[
                { key: "h", label: t("onHand"), value: item.onHand },
                { key: "r", label: t("reserved"), value: item.reserved },
                {
                  key: "a",
                  label: t("available"),
                  value: <span data-testid="stock-available">{item.available}</span>,
                  strong: true,
                },
              ]}
            />
          </Card>
          <Card title={t("change")}>
            <StockForm productId={item.id} />
          </Card>
        </div>
        <Card title={t("history")}>
          {item.adjustments.length === 0 ? (
            <p className="text-small text-muted-foreground">{t("historyEmpty")}</p>
          ) : (
            <DataTable
              label={t("history")}
              head={[
                { key: "w", label: t("when") },
                { key: "r", label: t("reason") },
                { key: "p", label: t("who") },
                { key: "d", label: "±", end: true },
                { key: "a", label: t("after"), end: true },
              ]}
            >
              {item.adjustments.map((h) => (
                <tr key={h.id}>
                  <Cell className="whitespace-nowrap">{formatDateTime(h.createdAt, locale)}</Cell>
                  <Cell>
                    {t(`reasons.${h.reason}`)}
                    {h.order ? (
                      <>
                        {" "}
                        <Link href={adminRoutes.order(h.order.number)} className={rowLink}>
                          {h.order.number}
                        </Link>
                      </>
                    ) : null}
                    {h.note ? (
                      <span className="text-muted-foreground block" dir="auto">
                        {h.note}
                      </span>
                    ) : null}
                  </Cell>
                  <Cell>
                    {h.actorId ? <bdi>{item.names.get(h.actorId) ?? "?"}</bdi> : o("system")}
                  </Cell>
                  <Cell
                    end
                    className={
                      h.delta > 0 ? "text-success font-semibold" : "text-danger font-semibold"
                    }
                  >
                    <bdi dir="ltr">{h.delta > 0 ? `+${h.delta}` : `\u2212${-h.delta}`}</bdi>
                  </Cell>
                  <Cell end>{h.onHandAfter}</Cell>
                </tr>
              ))}
            </DataTable>
          )}
        </Card>
      </div>
    </>
  );
}
