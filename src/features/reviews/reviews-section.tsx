import { getLocale, getTranslations } from "next-intl/server";
import { PageLinks } from "@/components/layout/page-links";
import { routes } from "@/config/routes";
import { productHref } from "@/domain/catalog";
import { REVIEW_SORTS, averageRating, type ReviewSort, type ReviewView } from "@/domain/review";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { formatDate } from "@/lib/format-datetime";
import { getSession } from "@/server/auth/session";
import { getOwnReview, getReviewsPage, mayReview } from "@/server/services/review.service";
import { HelpfulButton } from "./helpful-button";
import { OwnReviewPanel } from "./own-review-panel";
import { RatingSummary } from "./rating-summary";
import { Stars } from "./stars";

const reviewsHref = (slug: string, sort: ReviewSort, page: number) => {
  const q = new URLSearchParams();
  if (sort !== "helpful") q.set("rsort", sort);
  if (page > 1) q.set("rpage", String(page));
  const s = q.toString();
  return `${productHref(slug)}${s ? `?${s}` : ""}#reviews`;
};

/**
 * The reviews block of a product page (ADR 0039): summary, the reviewer's own panel, the sort links and ten
 * reviews. It reads the session, so it streams behind Suspense on a page that is already rendered per request. The
 * list is plain links (`?rsort=` and `?rpage=`), so it works without script, and the page's canonical URL ignores them.
 */
export async function ReviewsSection({
  productId,
  slug,
  count,
  sum,
  sort,
  page,
}: {
  productId: string;
  slug: string;
  count: number;
  sum: number;
  sort: ReviewSort;
  page: number;
}) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations({ locale, namespace: "Reviews" });
  const session = await getSession();
  const viewerId = session?.user.id ?? null;
  const [data, own] = await Promise.all([
    getReviewsPage({ productId, viewerId, sort, page }),
    viewerId ? getOwnReview(productId, viewerId) : Promise.resolve(null),
  ]);
  const loginHref = `${routes.login}?next=${encodeURIComponent(`${productHref(slug)}#reviews`)}`;
  const buyer = own !== null || (viewerId !== null && (await mayReview(productId, viewerId)));
  const viewer = !session
    ? "guest"
    : !session.user.emailVerified
      ? "unverified"
      : buyer
        ? "buyer"
        : "visitor";
  const empty = averageRating(count, sum) === null;

  const panel = (
    <OwnReviewPanel
      productId={productId}
      viewer={viewer}
      loginHref={loginHref}
      own={
        own
          ? {
              id: own.id,
              rating: own.rating,
              title: own.title,
              body: own.body,
              hidden: own.status === "HIDDEN",
            }
          : null
      }
    />
  );

  return (
    <section
      aria-labelledby="reviews-heading"
      className="flex flex-col gap-6"
      data-testid="reviews"
    >
      <h2 id="reviews-heading" className="sr-only">
        {t("title")}
      </h2>
      {/* Nothing to read yet: one calm invitation across the page, not a lonely box in a column made for a summary. The
          panel keeps its place in both layouts, so its thank-you survives the first review. */}
      <div
        data-empty={empty || undefined}
        className={
          empty
            ? "bg-card rounded-panel px-6 py-14 sm:rounded-3xl"
            : "grid gap-8 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:items-start lg:gap-14"
        }
      >
        <div
          className={
            empty ? "flex flex-col items-center gap-3 text-center" : "flex min-w-0 flex-col gap-6"
          }
        >
          {empty ? (
            <div className="flex flex-col items-center gap-3">
              <Stars value={0} className="size-6" />
              <p className="text-heading font-semibold" data-testid="reviews-empty">
                {t("none")}
              </p>
            </div>
          ) : (
            <RatingSummary count={count} sum={sum} distribution={data.distribution} />
          )}
          <div className={empty && viewer === "buyer" ? "mt-3 w-full max-w-xl text-start" : ""}>
            {panel}
          </div>
        </div>
        {data.total > 0 ? (
          <div className="flex min-w-0 flex-col gap-4">
            <nav aria-label={t("sortLabel")} className="flex flex-wrap items-center gap-2">
              <span className="text-small text-muted-foreground">{t("sortLabel")}:</span>
              {REVIEW_SORTS.map((s) => (
                <Link
                  key={s}
                  href={reviewsHref(slug, s, 1)}
                  rel="nofollow"
                  scroll={false}
                  aria-current={s === sort ? "true" : undefined}
                  data-testid={`review-sort-${s}`}
                  className={`text-small inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-4 font-medium ${
                    s === sort
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {t(`sort${s[0]!.toUpperCase()}${s.slice(1)}` as "sortHelpful")}
                </Link>
              ))}
            </nav>
            <ul
              aria-label={t("listLabel")}
              className="flex flex-col gap-6"
              data-testid="review-list"
            >
              {data.reviews.map((r) => (
                <ReviewItem
                  key={r.id}
                  review={r}
                  locale={locale}
                  signedIn={viewer !== "guest"}
                  verifiedEmail={viewer === "visitor" || viewer === "buyer"}
                  loginHref={loginHref}
                  t={t}
                />
              ))}
            </ul>
            <PageLinks
              page={data.page}
              pages={data.pageCount}
              href={(n) => reviewsHref(slug, sort, n)}
              nofollow
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ReviewItem({
  review: r,
  locale,
  verifiedEmail,
  loginHref,
  t,
}: {
  review: ReviewView;
  locale: Locale;
  signedIn: boolean;
  verifiedEmail: boolean;
  loginHref: string;
  t: Awaited<ReturnType<typeof getTranslations<"Reviews">>>;
}) {
  const state = r.mine ? "own" : verifiedEmail ? "member" : "guest";
  return (
    <li
      className="border-border flex flex-col gap-3 border-b pb-6 last:border-b-0"
      data-testid="review-item"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={r.rating} />
        <span className="sr-only">{t("ratedLabel", { rating: r.rating })}</span>
        {r.title ? (
          <h3 className="font-semibold break-words" lang={r.language} dir="auto">
            {r.title}
          </h3>
        ) : null}
      </div>
      <p className="text-small text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>{t("by", { name: r.reviewer })}</span>
        <time dateTime={r.createdAt.toISOString()}>{formatDate(r.createdAt, locale)}</time>
        {r.edited ? <span>{t("edited")}</span> : null}
        {r.verifiedPurchase ? (
          <span className="text-success font-medium" data-testid="verified-badge">
            {t("verified")}
          </span>
        ) : null}
      </p>
      <p className="max-w-prose break-words whitespace-pre-line" lang={r.language} dir="auto">
        {r.body}
      </p>
      <HelpfulButton
        reviewId={r.id}
        initialCount={r.helpfulCount}
        initialVoted={r.votedHelpful}
        state={state}
        loginHref={loginHref}
      />
    </li>
  );
}
