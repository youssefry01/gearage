import { textIn } from "@/i18n/text";
import { Heart } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageLinks } from "@/components/layout/page-links";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { accountRoutes, routes } from "@/config/routes";
import { parsePageParam } from "@/domain/order-view";
import { MAX_WISHLIST } from "@/domain/wishlist";
import { accountMetadata } from "@/features/account/account-metadata";
import { AccountShell } from "@/features/account/account-shell";
import { requireAcceptedTerms, requireSession } from "@/features/account/require-session";
import { ProductCard } from "@/features/catalog/product-card";
import { RemoveFromWishlist } from "@/features/wishlist/remove-button";
import { WishlistLive } from "@/features/wishlist/wishlist-live";
import { Link, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { getWishlistPage } from "@/server/services/wishlist.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "wishlist", accountRoutes.wishlist)
    : {};
}

const pageHref = (page: number) =>
  page <= 1 ? accountRoutes.wishlist : `${accountRoutes.wishlist}?page=${page}`;

/**
 * The signed-in person's saved products, newest first, in numbered pages (ADR 0042). Each product is the same
 * card as in a listing (live price and stock) with a Remove button under it. A product that is not sold any more stays
 * in the list as a plain note, so it can still be removed and does not use up a slot unseen.
 */
export default async function WishlistPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.wishlist);
  await requireAcceptedTerms(locale, session, accountRoutes.wishlist);
  const requested = parsePageParam((await searchParams).page);
  const result = await getWishlistPage(session.user.id, requested);
  if (requested > result.page) redirect({ href: pageHref(result.page), locale });
  const t = await getTranslations({ locale, namespace: "Wishlist" });
  const lang = locale as Locale;

  return (
    <AccountShell locale={locale} current="wishlist" title={t("title")} intro={t("intro")}>
      <WishlistLive />
      {result.total === 0 ? (
        <EmptyState
          icon={Heart}
          title={t("emptyTitle")}
          body={t("emptyBody")}
          testId="wishlist-empty"
        >
          <Link href={routes.search} className={buttonStyles({ variant: "primary" })}>
            {t("browse")}
          </Link>
        </EmptyState>
      ) : (
        <>
          <p
            id="wishlist-summary"
            tabIndex={-1}
            data-testid="wishlist-summary"
            className="text-muted-foreground focus-visible:outline-ring rounded-control focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("count", { count: result.total, max: MAX_WISHLIST })}
          </p>
          <ul
            aria-label={t("listLabel")}
            className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-2 xl:grid-cols-3"
          >
            {result.entries.map((entry) => (
              <li
                key={entry.productId}
                className="flex min-w-0 flex-col gap-2"
                data-testid="wishlist-item"
              >
                {entry.kind === "product" ? (
                  <>
                    <div className="min-h-0 flex-1">
                      <ProductCard product={entry.card} showWishlist={false} />
                    </div>
                    <RemoveFromWishlist
                      productId={entry.productId}
                      title={textIn(entry.card.title, lang)}
                    />
                  </>
                ) : (
                  <>
                    <div className="border-border bg-card rounded-panel flex flex-1 flex-col gap-1 border p-4">
                      <p className="font-medium break-words">{textIn(entry.title, lang)}</p>
                      <p className="text-small text-danger font-medium">{t("gone")}</p>
                      <p className="text-small text-muted-foreground">{t("goneBody")}</p>
                    </div>
                    <RemoveFromWishlist
                      productId={entry.productId}
                      title={textIn(entry.title, lang)}
                    />
                  </>
                )}
              </li>
            ))}
          </ul>
          <PageLinks page={result.page} pages={result.pages} href={pageHref} nofollow />
        </>
      )}
    </AccountShell>
  );
}
