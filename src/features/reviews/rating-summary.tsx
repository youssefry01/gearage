import { useLocale, useTranslations } from "next-intl";
import { averageRating, distributionPercents, type RatingDistribution } from "@/domain/review";
import type { Locale } from "@/i18n/locales";
import { Stars } from "./stars";

const number = (n: number, locale: Locale) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(n);

/** The small line under the product title: stars, the average and a link to the reviews. Nothing when unrated. */
export function RatingLine({ count, sum }: { count: number; sum: number }) {
  const t = useTranslations("Reviews");
  const locale = useLocale() as Locale;
  const avg = averageRating(count, sum);
  if (avg === null) return null;
  return (
    <a
      href="#reviews"
      className="text-small hover:text-link inline-flex min-h-11 w-fit items-center gap-2"
      data-testid="rating-line"
      aria-label={t("jumpToReviews", { rating: number(avg, locale), count })}
    >
      <Stars value={avg} />
      <span aria-hidden="true" className="font-semibold">
        {number(avg, locale)}
      </span>
      <span aria-hidden="true" className="text-muted-foreground">
        ({number(count, locale)})
      </span>
    </a>
  );
}

/** The big average and one bar per star. Bars are decoration; every row has its figures as text. */
export function RatingSummary({
  count,
  sum,
  distribution,
}: {
  count: number;
  sum: number;
  distribution: RatingDistribution;
}) {
  const t = useTranslations("Reviews");
  const locale = useLocale() as Locale;
  const avg = averageRating(count, sum);
  if (avg === null) return null;
  const percents = distributionPercents(distribution);
  return (
    <section
      aria-label={t("summaryLabel")}
      className="flex flex-col gap-4"
      data-testid="rating-summary"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-display font-bold" data-testid="rating-average">
          <bdi>{number(avg, locale)}</bdi>
        </p>
        <div className="flex flex-col gap-1">
          <Stars value={avg} className="size-5" />
          <p className="text-small text-muted-foreground">
            {t("outOf", { rating: number(avg, locale) })} · {t("count", { count })}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-1">
        {([5, 4, 3, 2, 1] as const).map((stars) => (
          <li key={stars} className="flex min-h-6 items-center gap-3">
            <span className="text-small w-24 shrink-0">
              {t("distRow", { stars: number(stars, locale), count: distribution[stars] })}
            </span>
            <span
              aria-hidden="true"
              className="bg-secondary rounded-control h-2 flex-1 overflow-hidden"
            >
              <span
                className="bg-primary rounded-control block h-full"
                style={{ width: `${percents[stars]}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
