import { CircleAlert, Clock, Undo2 } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { accountRoutes, checkoutRoutes, routes } from "@/config/routes";
import { returnState } from "@/domain/payment-view";
import { requireSession } from "@/features/account/require-session";
import { PayNowButton } from "@/features/payments/pay-now-button";
import { PaymentPoller } from "@/features/payments/payment-poller";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { isAppError } from "@/lib/errors";
import { getMyOrder } from "@/server/services/order.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; orderId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Payment.return" });
  return {
    title: t("title"),
    // A private page addressed by an order id: never indexed, canonical is the bare checkout path, no referrer.
    alternates: { canonical: `/${locale}${checkoutRoutes.checkout}` },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/**
 * Where the browser lands after the card gateway (ADR 0037). It NEVER believes the address it was opened with:
 * the gateway's `success=true` or any other query parameter is ignored, and the page re-reads the order from the
 * database. An order is paid only after the gateway's signed server-to-server callback has been verified (ADR 0036), so:
 *  - paid (or not a card order): on to the confirmation page;
 *  - still waiting: say so, check again every few seconds, and offer "Pay now" while a payment page can still open;
 *  - closed unpaid, or paid after it closed: say exactly that, calmly.
 * Owner-only; another person's order id or an unknown one is the same 404.
 */
export default async function PaymentReturnPage({ params }: Props) {
  const { locale, orderId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, checkoutRoutes.paymentReturn(orderId));
  const order = await getMyOrder(session.user.id, orderId).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") return null;
    throw e;
  });
  if (!order) notFound();

  const state = returnState(order, new Date());
  if (state === "paid" || state === "not_card" || state === "waiting_transfer")
    redirect({ href: checkoutRoutes.confirmation(order.id), locale });

  const t = await getTranslations({ locale, namespace: "Payment.return" });
  const Icon =
    state === "waiting" || state === "window_closed"
      ? Clock
      : state === "refund_due" || state === "refunded"
        ? Undo2
        : CircleAlert;

  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-6 sm:py-8"
      data-testid="payment-return"
      data-state={state}
    >
      <section
        aria-labelledby="payment-return-heading"
        className="border-border bg-card rounded-panel flex max-w-2xl flex-col gap-4 border p-4 sm:p-6"
      >
        <h1 id="payment-return-heading" className="text-title flex items-center gap-3 font-bold">
          <Icon aria-hidden="true" className="size-8 shrink-0" />
          {t(`${state}.heading` as never)}
        </h1>
        <p className="text-heading font-semibold">
          {t("number")}: <bdi data-testid="order-number">{order.number}</bdi>
        </p>
        <p className="text-muted-foreground" data-testid="payment-return-body">
          {t(`${state}.body` as never)}
        </p>

        {state === "waiting" ? (
          <>
            <PaymentPoller />
            <PayNowButton orderId={order.id} />
          </>
        ) : null}
        {state === "window_closed" ? <PaymentPoller /> : null}

        <div className="flex flex-wrap gap-3">
          <Link
            href={accountRoutes.order(order.id)}
            className={buttonStyles({ variant: "secondary" })}
            data-testid="payment-return-order"
          >
            {t("viewOrder")}
          </Link>
          {state === "closed" ? (
            <Link href={routes.home} className={buttonStyles()}>
              {t("continueShopping")}
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  );
}
