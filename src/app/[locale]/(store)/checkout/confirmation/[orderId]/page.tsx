import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { accountRoutes, checkoutRoutes, routes } from "@/config/routes";
import { formatAddressLines } from "@/domain/address";
import { toLocalMobile } from "@/domain/auth";
import { formatPrice } from "@/domain/money";
import { returnState } from "@/domain/payment-view";
import { requireSession } from "@/features/account/require-session";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { isAppError } from "@/lib/errors";
import { pageMetadata } from "@/lib/seo";
import { getMyOrder } from "@/server/services/order.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; orderId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Checkout.confirmation" });
  const title = t("title");
  return {
    title,
    // No order id in any shared metadata: canonical is the bare checkout path, never indexed, no referrer.
    ...pageMetadata(locale, { title, path: checkoutRoutes.checkout }),
    alternates: { canonical: `/${locale}${checkoutRoutes.checkout}` },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/**
 * The page after "Place order" (M6b-2, ADR 0034). Owner-only: the order is fetched with the signed-in person's id, and
 * another person's order id (or an unknown one) is a 404 that reveals nothing. It shows what the ORDER stored (its
 * snapshot), never the live catalog, so it reads the same after later price edits.
 */
export default async function ConfirmationPage({ params }: Props) {
  const { locale, orderId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, checkoutRoutes.confirmation(orderId));
  const order = await getMyOrder(session.user.id, orderId).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") return null;
    throw e;
  });
  if (!order) notFound();
  // A card order that is not paid is not "placed" yet: the payment page says where it stands (M7a-2).
  const card = order.paymentMethod === "CARD";
  if (card && returnState(order, new Date()) !== "paid")
    redirect({ href: checkoutRoutes.paymentReturn(order.id), locale });

  const t = await getTranslations({ locale, namespace: "Checkout.confirmation" });
  const ta = await getTranslations({ locale, namespace: "Account.addresses" });
  const tc = await getTranslations({ locale, namespace: "Cart" });
  const money = (n: number) => formatPrice(n, locale);
  const number = new Intl.NumberFormat(locale, { numberingSystem: "latn" });
  const addressLines = formatAddressLines(
    {
      governorate: order.shipGovernorate,
      city: order.shipCity,
      area: order.shipArea,
      street: order.shipStreet,
      building: order.shipBuilding,
      floor: order.shipFloor,
      apartment: order.shipApartment,
      landmark: order.shipLandmark,
    },
    locale,
    { floor: ta("floorWord"), apartment: ta("apartmentWord"), landmark: ta("landmarkWord") },
  );

  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-6 sm:py-8"
      data-testid="order-confirmation"
    >
      <header className="flex flex-col gap-2">
        <h1 className="text-title flex items-center gap-3 font-bold">
          <CheckCircle2 aria-hidden="true" className="text-success size-8 shrink-0" />
          {t("heading")}
        </h1>
        <p className="text-heading font-semibold">
          {t("number")}: <bdi data-testid="order-number">{order.number}</bdi>
        </p>
        <p className="text-muted-foreground">{t("intro", { email: order.customerEmail })}</p>
        <p>{card ? t("paidNote") : t("payNote")}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <section
          aria-labelledby="confirm-items"
          className="border-border bg-card rounded-card flex flex-col gap-3 border p-4 sm:p-6"
        >
          <h2 id="confirm-items" className="text-heading font-bold">
            {t("itemsTitle")}
          </h2>
          <ul className="divide-border flex flex-col divide-y">
            {order.items.map((i) => (
              <li
                key={i.id}
                className="flex items-baseline justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium">
                    {(locale === "ar" ? i.titleAr : i.titleEn) || i.titleEn}
                  </span>
                  <span className="text-small text-muted-foreground">
                    {`× ${number.format(i.quantity)}`}
                  </span>
                </span>
                <bdi className="font-semibold tabular-nums">{money(i.lineSubtotal)}</bdi>
              </li>
            ))}
          </ul>
        </section>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[calc(var(--header-sticky-h)+1rem)]">
          <section
            aria-labelledby="confirm-totals"
            className="border-border bg-card rounded-card flex flex-col gap-3 border p-4"
          >
            <h2 id="confirm-totals" className="sr-only">
              {t("totalTitle")}
            </h2>
            <dl className="flex flex-col gap-2">
              <Row label={t("subtotal")}>
                <bdi>{money(order.subtotal)}</bdi>
              </Row>
              {order.promoDiscount > 0 && order.promoCode ? (
                <Row label={t("discount", { code: order.promoCode })}>
                  <bdi className="text-success">{`\u2212${money(order.promoDiscount)}`}</bdi>
                </Row>
              ) : null}
              <Row label={t("delivery")}>
                <bdi>{order.shippingWaived ? t("deliveryFree") : money(order.shippingFee)}</bdi>
              </Row>
            </dl>
            <dl className="border-border border-t pt-3">
              <Row label={t("totalTitle")} strong>
                <bdi data-testid="order-total">{money(order.total)}</bdi>
              </Row>
            </dl>
          </section>

          <section className="border-border bg-card rounded-card flex flex-col gap-1 border p-4">
            <h2 className="font-bold">{t("deliveryTitle")}</h2>
            <p className="font-medium">{order.shipName}</p>
            <p className="text-small text-muted-foreground" dir="ltr">
              {toLocalMobile(order.shipPhone)}
            </p>
            {addressLines.map((line) => (
              <p key={line} className="text-small text-muted-foreground">
                {line}
              </p>
            ))}
            <p className="text-small text-muted-foreground mt-2">
              {t("etaTitle")}:{" "}
              {order.etaMinDays === order.etaMaxDays
                ? tc("deliveryEtaSame", { days: order.etaMinDays })
                : tc("deliveryEta", {
                    min: number.format(order.etaMinDays),
                    max: number.format(order.etaMaxDays),
                  })}
            </p>
          </section>

          <section className="border-border bg-card rounded-card flex flex-col gap-1 border p-4">
            <h2 className="font-bold">{t("paymentTitle")}</h2>
            <p data-testid="order-payment-method">
              {card ? t("paymentValueCard") : t("paymentValue")}
            </p>
            <p className="text-small text-muted-foreground">
              {t("statusTitle")}: {t("statusPending")}
            </p>
          </section>

          <Link href={routes.home} className={buttonStyles()}>
            {t("continueShopping")}
          </Link>
          <Link
            href={accountRoutes.orders}
            className={buttonStyles({ variant: "secondary" })}
            data-testid="order-my-orders"
          >
            {t("myOrders")}
          </Link>
        </aside>
      </div>
    </main>
  );
}

function Row({
  label,
  children,
  strong,
}: {
  label: string;
  children: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-3 ${strong ? "text-heading font-bold" : ""}`}
    >
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="text-end font-semibold tabular-nums">{children}</dd>
    </div>
  );
}
