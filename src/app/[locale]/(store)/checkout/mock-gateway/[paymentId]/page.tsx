import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { checkoutRoutes } from "@/config/routes";
import { formatPrice } from "@/domain/money";
import { requireSession } from "@/features/account/require-session";
import { MockGatewayPanel } from "@/features/payments/mock-gateway-panel";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { isAppError } from "@/lib/errors";
import { getMockGatewayView } from "@/server/services/mock-gateway.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; paymentId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Payment.mock" });
  return {
    title: t("title"),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/**
 * The stand-in for the card gateway's own page (M7a-2, ADR 0037), for development and tests only. In any deployment
 * whose gateway is not the mock this is a 404, exactly like an unknown address; the mock itself is refused in
 * production by the environment checks. It is owner-only like every order page, and it moves no money: its buttons ask
 * the server to answer the attempt as a gateway would, through the same signed path a real callback takes.
 */
export default async function MockGatewayPage({ params }: Props) {
  const { locale, paymentId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, checkoutRoutes.mockGateway(paymentId));
  const view = await getMockGatewayView(session.user.id, paymentId).catch((e: unknown) => {
    if (isAppError(e) && e.code === "NOT_FOUND") return null;
    throw e;
  });
  if (!view) notFound();

  const t = await getTranslations({ locale, namespace: "Payment.mock" });
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-6 sm:py-8"
    >
      <section
        aria-labelledby="mock-heading"
        className="border-border bg-card rounded-card flex max-w-xl flex-col gap-4 border p-4 sm:p-6"
      >
        <h1 id="mock-heading" className="text-title font-bold">
          {t("heading")}
        </h1>
        <p className="text-muted-foreground">{t("intro")}</p>
        <dl className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">{t("orderLabel")}</dt>
            <dd className="font-semibold">
              <bdi data-testid="mock-order-number">{view.orderNumber}</bdi>
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">{t("amountLabel")}</dt>
            <dd className="font-semibold tabular-nums">
              <bdi data-testid="mock-amount">{formatPrice(view.amount, locale)}</bdi>
            </dd>
          </div>
        </dl>
        <MockGatewayPanel paymentId={view.paymentId} orderId={view.orderId} open={view.open} />
        <Link
          href={checkoutRoutes.paymentReturn(view.orderId)}
          className={buttonStyles({ variant: "secondary" }) + " self-start"}
          data-testid="mock-back"
        >
          {t("back")}
        </Link>
      </section>
    </main>
  );
}
