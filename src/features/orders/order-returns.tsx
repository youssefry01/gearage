import { columnIn } from "@/i18n/text";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/button";
import { accountRoutes } from "@/config/routes";
import { formatPrice } from "@/domain/money";
import { REFUND_DAYS } from "@/domain/refund";
import { isOpenReturn, returnDeadline } from "@/domain/returns";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { formatDate } from "@/lib/format-datetime";
import type { getReturnView } from "@/server/services/return.service";
import { CancelReturn } from "./cancel-return";

/** The returns and refunds of one order, and the way to start a return. Renders nothing when there is nothing to say. */
export async function OrderReturns({
  view,
  locale,
}: {
  view: Awaited<ReturnType<typeof getReturnView>>;
  locale: Locale;
}) {
  const { ledger, reasons, balance } = view;
  const delivered = ledger.order.status === "DELIVERED" && ledger.deliveredAt !== null;
  if (!delivered && ledger.returns.length === 0 && ledger.refunds.length === 0 && !balance.owed)
    return null;
  const t = await getTranslations({ locale, namespace: "Account.returns" });
  const money = (n: number) => formatPrice(n, locale);
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });
  const titles = new Map(
    ledger.items.flatMap((i) => i.components).map((c) => [c.id, columnIn(c, "title", locale)]),
  );
  // The last date any open reason allows.
  const last =
    ledger.deliveredAt &&
    reasons.map((r) => returnDeadline(ledger.deliveredAt as Date, r)).sort((a, b) => +b - +a)[0];

  return (
    <section
      aria-labelledby="order-returns"
      className="border-border bg-card rounded-panel flex flex-col gap-4 border p-4 sm:p-6"
      data-testid="order-returns"
    >
      <h2 id="order-returns" className="text-heading font-semibold">
        {t("sectionTitle")}
      </h2>

      {balance.owed > 0 ? (
        <p className="font-semibold" data-testid="order-refund-owed">
          {t("owed", { amount: money(balance.owed), days: REFUND_DAYS })}
        </p>
      ) : null}

      {ledger.returns.length > 0 ? (
        <ul className="divide-border flex flex-col divide-y">
          {ledger.returns.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-2 py-3 first:pt-0"
              data-testid="order-return"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="font-semibold">{t("number", { number: r.number })}</h3>
                <p className="text-small font-medium" data-testid="order-return-status">
                  {t(`status.${r.status}`)}
                </p>
              </div>
              <p className="text-small text-muted-foreground">
                {t(`reasons.${r.reason}`)} ({formatDate(r.createdAt, locale)})
              </p>
              <ul className="text-small text-muted-foreground flex flex-col gap-0.5">
                {r.items.map((i) => (
                  <li key={i.componentId} className="break-words">
                    {`${titles.get(i.componentId) ?? ""} × ${number.format(i.quantity)}`}
                  </li>
                ))}
              </ul>
              {r.status === "REJECTED" || r.status === "CANCELLED" ? null : (
                <p className="text-small tabular-nums">
                  {t("refundValue", { amount: money(r.itemsRefund + r.shippingRefund) })}
                </p>
              )}
              {r.staffNote ? (
                <p className="text-small break-words">{t("staffNote", { note: r.staffNote })}</p>
              ) : null}
              <CancelReturn returnId={r.id} number={r.number} open={isOpenReturn(r.status)} />
            </li>
          ))}
        </ul>
      ) : null}

      {ledger.refunds.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{t("refundsTitle")}</h3>
          <ul className="flex flex-col gap-2" data-testid="order-refunds">
            {ledger.refunds.map((r) => (
              <li key={r.id} className="flex flex-col">
                <span className="tabular-nums">
                  {t("refundLine", {
                    amount: money(r.amount),
                    method: t(`methods.${r.method}`),
                    date: formatDate(r.createdAt, locale),
                  })}
                </span>
                <span className="text-small text-muted-foreground break-all">
                  {t("reference", { reference: r.reference })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {reasons.length > 0 && last ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-small text-muted-foreground">
            {t("deadline", { date: formatDate(last, locale) })}
          </p>
          <Link
            href={accountRoutes.orderReturn(ledger.order.id)}
            className={buttonStyles({ variant: "secondary" })}
            data-testid="order-return-start"
          >
            {t("request")}
          </Link>
        </div>
      ) : delivered && ledger.returns.length === 0 ? (
        <p className="text-small text-muted-foreground">{t("closed")}</p>
      ) : null}
    </section>
  );
}
