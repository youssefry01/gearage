import { textIn } from "@/i18n/text";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageLinks } from "@/components/layout/page-links";
import { buttonStyles } from "@/components/ui/button";
import { accountRoutes } from "@/config/routes";
import { productHref } from "@/domain/catalog";
import { parsePageParam } from "@/domain/order-view";
import { accountMetadata } from "@/features/account/account-metadata";
import { AccountShell } from "@/features/account/account-shell";
import { requireAcceptedTerms, requireSession } from "@/features/account/require-session";
import { Stars } from "@/features/reviews/stars";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { formatDate } from "@/lib/format-datetime";
import { listMyReviews } from "@/server/services/review.service";

/** Per-visitor page: it reads the session cookie, so it is never prerendered or cached (ADR 0024). */
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale)
    ? accountMetadata(locale, "reviews", accountRoutes.reviews)
    : {};
}

const pageHref = (page: number) =>
  page <= 1 ? accountRoutes.reviews : `${accountRoutes.reviews}?page=${page}`;

/**
 * The reviews this account wrote, newest first, ten to a page (ADR 0039). A hidden review is listed with a plain
 * note (only its author sees it). Editing and deleting happen on the product page, where the review lives.
 */
export default async function MyReviewsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const session = await requireSession(locale, accountRoutes.reviews);
  await requireAcceptedTerms(locale, session, accountRoutes.reviews);
  const requested = parsePageParam((await searchParams).page);
  const result = await listMyReviews(session.user.id, requested);
  if (requested > result.page) redirect({ href: pageHref(result.page), locale });
  const t = await getTranslations({ locale, namespace: "Account.reviews" });
  const r = await getTranslations({ locale, namespace: "Reviews" });

  return (
    <AccountShell locale={locale} current="reviews" title={t("title")} intro={t("intro")}>
      {result.total === 0 ? (
        <section
          data-testid="my-reviews-empty"
          className="border-border bg-background rounded-panel flex flex-col items-start gap-3 border p-5 sm:p-6"
        >
          <p className="text-muted-foreground">{t("empty")}</p>
        </section>
      ) : (
        <>
          <ul className="flex flex-col gap-3" data-testid="my-reviews-list">
            {result.items.map((item) => {
              const title = textIn(item.product.title, locale);
              return (
                <li
                  key={item.id}
                  data-testid="my-review"
                  className="border-border bg-background rounded-panel flex flex-col gap-3 border p-4 sm:p-5"
                >
                  <p className="font-semibold break-words">{title}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars value={item.rating} />
                    <span className="sr-only">{r("ratedLabel", { rating: item.rating })}</span>
                    <span className="text-small text-muted-foreground">
                      {t("posted", { date: formatDate(item.createdAt, locale) })}
                      {item.edited ? ` · ${r("edited")}` : ""}
                    </span>
                    {item.status === "HIDDEN" ? (
                      <span className="text-small text-warning font-medium">{t("hidden")}</span>
                    ) : null}
                  </div>
                  {item.title ? (
                    <p className="font-medium" dir="auto">
                      {item.title}
                    </p>
                  ) : null}
                  <p className="max-w-prose break-words whitespace-pre-line" dir="auto">
                    {item.body}
                  </p>
                  {item.product.available ? (
                    <Link
                      href={`${productHref(item.product.slug)}#reviews`}
                      className={`${buttonStyles({ variant: "secondary" })} w-fit`}
                    >
                      {t("viewProduct")}
                    </Link>
                  ) : (
                    <p className="text-small text-muted-foreground">{t("unavailable")}</p>
                  )}
                </li>
              );
            })}
          </ul>
          <PageLinks page={result.page} pages={result.pageCount} href={pageHref} nofollow />
        </>
      )}
    </AccountShell>
  );
}
