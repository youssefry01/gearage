import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { PageLinks } from "@/components/layout/page-links";
import { adminRoutes } from "@/config/admin-routes";
import { GIFT_CODE_STATUSES } from "@/domain/gift-codes";
import { CodeTable } from "@/features/admin/codes/code-table";
import { requireStaff } from "@/features/admin/require-staff";
import { FilterBar, FilterSelect, pageHref } from "@/features/admin/ui/filters";
import {
  Badge,
  Card,
  Cell,
  DataTable,
  EmptyState,
  PageHeader,
  rowLink,
} from "@/features/admin/ui/kit";
import { Link } from "@/i18n/navigation";
import type { RawQuery } from "@/server/services/admin-order.service";
import { codeCounts, listCodes } from "@/server/services/gift-code-staff.service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawQuery> };

/** Every gift card with how many codes are left, and a search over all codes (ADR 0059). */
export default async function CodesPage({ params, searchParams }: Props) {
  const { locale } = await requireStaff((await params).locale, "codes", adminRoutes.codes);
  const query = await searchParams;
  const [cards, list, t, st] = await Promise.all([
    codeCounts(),
    listCodes(query),
    getTranslations({ locale, namespace: "Admin.codes" }),
    getTranslations({ locale, namespace: "Admin.product" }),
  ]);
  const { filter } = list;
  const filtered = Boolean(filter.q || filter.status || filter.productId);
  return (
    <>
      <PageHeader title={t("title")} description={t("body")} />
      {cards.length === 0 ? (
        <EmptyState title={t("noCards")} body={t("noCardsBody")} />
      ) : (
        <Card title={t("stock")}>
          <DataTable
            label={t("stock")}
            head={[
              { key: "c", label: t("card") },
              { key: "f", label: t("statuses.AVAILABLE"), end: true },
              { key: "s", label: t("statuses.SOLD"), end: true },
              { key: "w", label: t("statuses.WITHDRAWN"), end: true },
            ]}
          >
            {cards.map((c) => (
              <tr key={c.id}>
                <Cell>
                  <Link href={`${adminRoutes.product(c.id)}#codes`} className={rowLink}>
                    <bdi>{columnIn(c, "title", locale)}</bdi>
                  </Link>{" "}
                  {c.status === "ACTIVE" ? null : (
                    <Badge>{st(`statuses.${c.status as "DRAFT"}`)}</Badge>
                  )}
                </Cell>
                <Cell end>
                  {c.free <= c.lowStockThreshold ? (
                    <Badge tone={c.free === 0 ? "bad" : "warn"}>{c.free}</Badge>
                  ) : (
                    c.free
                  )}
                </Cell>
                <Cell end>{c.sold}</Cell>
                <Cell end>{c.withdrawn}</Cell>
              </tr>
            ))}
          </DataTable>
        </Card>
      )}
      <h2 className="font-semibold">{t("find")}</h2>
      <FilterBar
        q={filter.q ?? ""}
        searchLabel={t("search")}
        reset={filtered ? adminRoutes.codes : null}
        hidden={{ product: filter.productId }}
      >
        <FilterSelect
          name="status"
          label={t("status")}
          value={filter.status ?? ""}
          options={[
            { value: "", label: t("allStatuses") },
            ...GIFT_CODE_STATUSES.map((s) => ({ value: s, label: t(`statuses.${s}`) })),
          ]}
        />
      </FilterBar>
      {list.rows.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <CodeTable rows={list.rows} locale={locale} withProduct />
      )}
      <PageLinks
        page={list.page}
        pages={list.pages}
        href={pageHref(adminRoutes.codes, {
          q: filter.q,
          status: filter.status,
          product: filter.productId,
        })}
        nofollow
      />
    </>
  );
}
