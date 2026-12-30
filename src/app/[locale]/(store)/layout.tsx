import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { Analytics } from "@/components/layout/analytics";
import { CookieBanner } from "@/components/layout/cookie-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { OrdersPausedNotice } from "@/components/layout/orders-paused";
import { orderingNote, resolveTopBarLines } from "@/domain/store-settings";
import { AddedPanel } from "@/features/cart/added-panel";
import { CartProviders } from "@/features/cart/cart-client";
import { TermsNotice } from "@/features/content/terms-notice";
import { CompareTray } from "@/features/compare/compare-tray";
import { VisitBeacon } from "@/features/traffic/visit-beacon";
import { routing } from "@/i18n/routing";
import { getCategoryTree } from "@/server/services/category.service";
import { shownSettings } from "@/server/services/store-settings.service";

/**
 * Pages under this layout are statically generated and refreshed hourly (ISR), which also refreshes the contact and
 * social details read below. Admin edits revalidate them at once.
 */
export const revalidate = 3600;

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

/** The shopper's frame: header, footer, compare tray and cookie banner around every store page. */
export default async function StoreLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const [contact, topBar, categoryTree, ordering, methods] = await Promise.all([
    shownSettings.contact(),
    shownSettings.topBar(),
    getCategoryTree(),
    shownSettings.ordering(),
    shownSettings.methods(),
  ]);
  return (
    <CartProviders>
      <SiteHeader
        supportPhone={contact.phone}
        topBarLines={resolveTopBarLines(topBar, locale)}
        categoryTree={categoryTree}
      />
      {ordering.paused ? <OrdersPausedNotice note={orderingNote(ordering, locale)} /> : null}
      <TermsNotice />
      {children}
      <SiteFooter contact={contact} categoryTree={categoryTree} methods={methods} />
      <AddedPanel />
      <CompareTray />
      <CookieBanner />
      <VisitBeacon />
      <Analytics />
    </CartProviders>
  );
}
