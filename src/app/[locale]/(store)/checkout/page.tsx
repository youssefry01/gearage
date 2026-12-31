import { cardPaymentsEnabled, cardPaymentsInTestMode } from "@/server/payments";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { CirclePause } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { checkoutRoutes, routes } from "@/config/routes";
import { formatAddressLines, MAX_ADDRESSES } from "@/domain/address";
import { toLocalMobile } from "@/domain/auth";
import { ownCodeTerms } from "@/domain/gift-settings";
import { offeredMethods } from "@/domain/payment-settings";
import { orderingNote } from "@/domain/store-settings";
import { requireSession } from "@/features/account/require-session";
import { CheckoutBody, type CheckoutAddress } from "@/features/checkout/checkout-body";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { getProfile } from "@/server/services/account.service";
import { listAddresses } from "@/server/services/address.service";
import {
  getGiftSettings,
  getOrderingSettings,
  getPaymentSettings,
} from "@/server/services/store-settings.service";
import { getPayLater } from "@/server/services/protection.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ for?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Checkout" });
  const title = t("title");
  return {
    title,
    ...pageMetadata(locale, {
      title,
      description: t("metaDescription"),
      path: checkoutRoutes.checkout,
    }),
    // A private page: never indexed, no hreflang cluster, canonical is the bare path, no referrer.
    alternates: { canonical: `/${locale}${checkoutRoutes.checkout}` },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/**
 * Checkout (ADR 0034). Guests are sent to sign in and brought back here (the cart is kept and merges at
 * sign-in). The server reads only what is the signed-in person's own: their addresses and their name and phone for a
 * new address. Everything about the cart is priced by the browser's `/api/cart` request, like the cart page, and the
 * order itself is created by a Server Action that re-reads all of it.
 */
export default async function CheckoutPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, checkoutRoutes.checkout);
  const { for: wanted } = await searchParams;
  const cardReady = cardPaymentsEnabled();
  const [profile, addresses, t, crumbs, tcart, ta, ordering, payments, gifts] = await Promise.all([
    getProfile(session.user.id),
    listAddresses(session.user.id),
    getTranslations("Checkout"),
    getTranslations("Breadcrumb"),
    getTranslations("Cart"),
    getTranslations({ locale, namespace: "Account.addresses" }),
    getOrderingSettings(),
    getPaymentSettings(),
    getGiftSettings(),
  ]);
  const goods = offeredMethods(payments, { cardReady, prepaidOnly: false });
  const payLater = await getPayLater(session.user.id, goods.includes("CARD"));
  const words = {
    floor: ta("floorWord"),
    apartment: ta("apartmentWord"),
    landmark: ta("landmarkWord"),
  };
  const cards: CheckoutAddress[] = addresses.map((a) => ({
    id: a.id,
    isDefault: a.isDefault,
    title: a.label ?? a.recipientName,
    recipient: a.label ? a.recipientName : null,
    phone: toLocalMobile(a.phone),
    lines: formatAddressLines(a, locale, words),
    governorate: a.governorate,
  }));
  return (
    <main
      id="main"
      className="max-w-page px-gutter mx-auto flex w-full flex-1 flex-col gap-6 py-6 sm:py-8"
    >
      <Breadcrumbs
        items={[
          { label: crumbs("home"), href: "/" },
          { label: tcart("title"), href: routes.cart },
          { label: t("title") },
        ]}
        currentPath={checkoutRoutes.checkout}
      />
      <h1 className="text-title font-semibold">{t("title")}</h1>
      {ordering.paused ? (
        <EmptyState
          icon={CirclePause}
          title={t("pausedTitle")}
          body={orderingNote(ordering, locale) ?? t("pausedCheckout")}
          testId="checkout-paused"
        >
          <Link href={routes.cart} className={buttonStyles()}>
            {t("backToCart")}
          </Link>
        </EmptyState>
      ) : (
        <CheckoutBody
          addresses={cards}
          max={MAX_ADDRESSES}
          methods={{
            goods,
            codes: offeredMethods(payments, { cardReady, prepaidOnly: true }),
          }}
          payLater={payLater}
          transferHours={payments.transferHours}
          codeTerms={ownCodeTerms(gifts, locale)}
          only={wanted === "goods" || wanted === "codes" ? wanted : null}
          cardTestMode={cardPaymentsInTestMode()}
          defaults={{
            recipientName: `${profile.firstName} ${profile.lastName}`,
            phone: toLocalMobile(profile.phone),
          }}
        />
      )}
    </main>
  );
}
