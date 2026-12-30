import { intlTag } from "@/i18n/text";
import { Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { averageRating, distributionPercents, type RatingDistribution } from "@/domain/review";
import type { Locale } from "@/i18n/locales";
import { Stars } from "./stars";

const number = (n: number, locale: Locale) =>
  new Intl.NumberFormat(intlTag(locale), {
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
        <p className="text-display font-semibold" data-testid="rating-average">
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
          <li key={stars} className="text-small flex min-h-6 items-center gap-2.5">
            <span className="sr-only">
              {t("distRow", { stars: number(stars, locale), count: distribution[stars] })}
            </span>
            <span aria-hidden="true" className="inline-flex w-7 items-center gap-1 tabular-nums">
              {number(stars, locale)}
              <Star className="text-star size-3.5 fill-current" strokeWidth={1.5} />
            </span>
            <span
              aria-hidden="true"
              className="bg-secondary h-1.5 flex-1 overflow-hidden rounded-full"
            >
              <span
                className="bg-star block h-full rounded-full"
                style={{ width: `${percents[stars]}%` }}
              />
            </span>
            <span
              aria-hidden="true"
              className="text-muted-foreground min-w-6 text-end tabular-nums"
            >
              {number(distribution[stars], locale)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
