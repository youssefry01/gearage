import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { adminRoutes } from "@/config/admin-routes";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { formatDate } from "@/lib/format-datetime";
import type { listCodes } from "@/server/services/gift-code-staff.service";
import { CODE_TONE } from "../tones";
import { Badge, Cell, DataTable, rowLink } from "../ui/kit";
import { CodeActions } from "./code-forms";

type Rows = Awaited<ReturnType<typeof listCodes>>["rows"];

/** Codes by reference and last characters. The code itself is one press away, and every press is written down. */
export async function CodeTable({
  rows,
  locale,
  withProduct,
}: {
  rows: Rows;
  locale: Locale;
  withProduct: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "Admin.codes" });
  return (
    <DataTable
      label={t("title")}
      head={[
        { key: "r", label: t("reference") },
        ...(withProduct ? [{ key: "p", label: t("card") }] : []),
        { key: "s", label: t("status") },
        { key: "d", label: t("addedOn") },
        { key: "a", label: <span className="sr-only">{t("show")}</span>, end: true },
      ]}
    >
      {rows.map((c) => (
        <tr key={c.id} data-testid="code-row">
          <Cell>
            <bdi className="font-semibold">{c.reference}</bdi>
            <span className="text-muted-foreground block">
              {t("ends")}{" "}
              <bdi dir="ltr" translate="no">
                …{c.hint}
              </bdi>
            </span>
          </Cell>
          {withProduct ? (
            <Cell>
              <Link href={adminRoutes.product(c.product.id)} className={rowLink}>
                <bdi>{columnIn(c.product, "title", locale)}</bdi>
              </Link>
            </Cell>
          ) : null}
          <Cell>
            <Badge tone={CODE_TONE[c.status]}>{t(`statuses.${c.status}`)}</Badge>
            {c.orderItem ? (
              <span className="block">
                <Link href={adminRoutes.order(c.orderItem.order.number)} className={rowLink}>
                  {t("order", { number: c.orderItem.order.number })}
                </Link>
              </span>
            ) : null}
            {c.withdrawnReason ? (
              <bdi className="text-muted-foreground block">{c.withdrawnReason}</bdi>
            ) : null}
          </Cell>
          <Cell className="whitespace-nowrap">{formatDate(c.createdAt, locale)}</Cell>
          <Cell end>
            <CodeActions id={c.id} reference={c.reference} free={c.status === "AVAILABLE"} />
          </Cell>
        </tr>
      ))}
    </DataTable>
  );
}
