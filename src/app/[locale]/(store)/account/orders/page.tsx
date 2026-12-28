import { displayStatus } from "@/domain/payment-view";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageLinks } from "@/components/layout/page-links";
import { buttonStyles } from "@/components/ui/button";
import { accountRoutes, routes } from "@/config/routes";
import { formatPrice } from "@/domain/money";
import { parsePageParam } from "@/domain/order-view";
import { accountMetadata } from "@/features/account/account-metadata";
import { AccountShell } from "@/features/account/account-shell";
import { requireSession } from "@/features/account/require-session";
import { OrderStatusBadge } from "@/features/orders/order-status-badge";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { formatDate } from "@/lib/format-datetime";
import { listMyOrders } from "@/server/services/order.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "orders", accountRoutes.orders)
    : {};
}

const pageHref = (page: number) =>
  page <= 1 ? accountRoutes.orders : `${accountRoutes.orders}?page=${page}`;

/**
 * The person's orders, newest first, ten to a page (M6b-2b, ADR 0035). Numbered pages in the URL (`?page=N`), so the
 * back button and a shared link behave; a page past the end redirects to the last one instead of showing nothing.
 * Each card is ONE link (the order number) stretched over the whole card, so there is a single tab stop per order.
 */
export default async function OrdersPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.orders);
  const requested = parsePageParam((await searchParams).page);
  const result = await listMyOrders(session.user.id, requested);
  if (requested > result.page) redirect({ href: pageHref(result.page), locale });

  const t = await getTranslations({ locale, namespace: "Account.orders" });
  const money = (n: number) => formatPrice(n, locale);

  return (
    <AccountShell locale={locale} current="orders" title={t("title")} intro={t("intro")}>
      {result.total === 0 ? (
        <section
          data-testid="orders-empty"
          className="border-border bg-card rounded-panel flex flex-col items-start gap-3 border p-5 sm:p-6"
        >
          <h2 className="text-heading font-semibold">{t("empty")}</h2>
          <p className="text-muted-foreground">{t("emptyHint")}</p>
          <Link href={routes.home} className={buttonStyles()}>
            {t("startShopping")}
          </Link>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-heading font-semibold">{t("listLabel")}</h2>
            <p className="text-small text-muted-foreground" data-testid="orders-count">
              {t("count", { total: result.total })}
            </p>
          </div>
          <ul className="flex flex-col gap-3" data-testid="order-list">
            {result.orders.map((o) => {
              const title = (locale === "ar" ? o.firstTitleAr : o.firstTitleEn) || o.firstTitleEn;
              return (
                <li
                  key={o.id}
                  data-testid="order-card"
                  className="border-border bg-card rounded-card duration-fast ease-standard has-[a:hover]:bg-accent has-[a:focus-visible]:outline-ring relative flex flex-col gap-2 border p-4 transition-colors has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-heading font-semibold">
                      <Link
                        href={accountRoutes.order(o.id)}
                        data-testid="order-link"
                        className="inline-flex min-h-11 items-center after:absolute after:inset-0 focus-visible:outline-transparent"
                      >
                        {t("orderLabel", { number: o.number })}
                      </Link>
                    </h3>
                    <OrderStatusBadge
                      status={displayStatus(o)}
                      label={t(`status.${displayStatus(o)}`)}
                    />
                  </div>
                  <p className="text-small text-muted-foreground">
                    {t("placedOn", { date: formatDate(o.placedAt, locale) })}
                    {" · "}
                    {t("units", { count: o.itemCount })}
                  </p>
                  <p className="break-words">
                    {title}
                    {o.otherLines > 0 ? (
                      <span className="text-muted-foreground">{` ${t("otherLines", { count: o.otherLines })}`}</span>
                    ) : null}
                  </p>
                  <p className="font-semibold">
                    {t("total")}: <bdi className="tabular-nums">{money(o.total)}</bdi>
                    <span className="text-small text-muted-foreground font-normal">
                      {` · ${o.paymentMethod === "COD" ? t("paymentCod") : t("paymentCard")}`}
                    </span>
                  </p>
                </li>
              );
            })}
          </ul>
          <PageLinks page={result.page} pages={result.pages} href={pageHref} nofollow />
        </>
      )}
    </AccountShell>
  );
}
