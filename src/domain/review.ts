import type { Locale } from "@/i18n/locales";
import { z } from "zod";

/**
 * Reviews and ratings (ADR 0039). Pure: no I/O, no framework. Zod messages are CODES the UI translates under
 * `Reviews.errors`, like every form.
 */

export const REVIEW_LIMITS = { titleMax: 100, bodyMin: 10, bodyMax: 2000 } as const;
export const REVIEWS_PAGE_SIZE = 10;
export const MIN_RATING = 1;
export const MAX_RATING = 5;

export const REVIEW_SORTS = ["helpful", "newest", "highest", "lowest"] as const;
export type ReviewSort = (typeof REVIEW_SORTS)[number];
export const DEFAULT_REVIEW_SORT: ReviewSort = "helpful";

export const parseReviewSort = (raw: string | undefined): ReviewSort =>
  (REVIEW_SORTS as readonly string[]).includes(raw ?? "")
    ? (raw as ReviewSort)
    : DEFAULT_REVIEW_SORT;

/** Control characters other than a line break or tab never belong in a review. */
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029]/;

/** Collapses runs of spaces and tabs, keeps line breaks (at most one blank line), trims. */
export function tidyBody(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const tidyLine = (value: string): string => value.replace(/\s+/g, " ").trim();

const ratingSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v),
  z
    .number({ error: "rating_required" })
    .int({ error: "rating_required" })
    .min(MIN_RATING, { error: "rating_required" })
    .max(MAX_RATING, { error: "rating_required" }),
);

const titleSchema = z
  .preprocess(
    (v) => (v === null || v === undefined ? "" : v),
    z
      .string({ error: "invalid_text" })
      .refine((v) => !CONTROL.test(v), { error: "invalid_text" })
      .transform(tidyLine)
      .pipe(z.string().max(REVIEW_LIMITS.titleMax, { error: "title_too_long" })),
  )
  .transform((v) => (v === "" ? null : v));

const bodySchema = z
  .string({ error: "body_required" })
  .refine((v) => !CONTROL.test(v), { error: "invalid_text" })
  .transform(tidyBody)
  .pipe(
    z
      .string()
      .min(1, { error: "body_required" })
      .min(REVIEW_LIMITS.bodyMin, { error: "body_too_short" })
      .max(REVIEW_LIMITS.bodyMax, { error: "body_too_long" }),
  );

/** What the review form sends: the rating, an optional headline and the text. */
export const reviewFieldsSchema = z.object({
  rating: ratingSchema,
  title: titleSchema,
  body: bodySchema,
});
export type ReviewFields = z.infer<typeof reviewFieldsSchema>;

const uuid = z.string().uuid({ error: "invalid_id" });
export const saveReviewSchema = reviewFieldsSchema.extend({ productId: uuid });
export const reviewIdSchema = z.object({ reviewId: uuid });
export const productIdSchema = z.object({ productId: uuid });

/**
 * The language a text is written in: Arabic when most of its letters are Arabic-script, else English. Used for the
 * `lang` attribute of the shown text (screen readers pick the right voice) and nothing else.
 */
export function detectReviewLanguage(text: string): Locale {
  let arabic = 0;
  let latin = 0;
  for (const ch of text) {
    if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/u.test(ch)) arabic++;
    else if (/\p{L}/u.test(ch)) latin++;
  }
  return arabic > latin ? "ar" : "en";
}

/** "Mona Ahmed" -> "Mona A."; a single name stays as it is. Never an email, never the full surname. */
export function reviewerName(firstName: string, lastName: string): string {
  const first = tidyLine(firstName);
  const last = tidyLine(lastName);
  const initial = [...last][0];
  if (!first) return initial ? `${initial}.` : "";
  return initial ? `${first} ${initial}.` : first;
}

export type RatingDistribution = Readonly<Record<1 | 2 | 3 | 4 | 5, number>>;

/**
 * Average from the product's counters in tenths (43 = 4.3), rounded half up in INTEGER arithmetic, or null when nobody
 * has rated it. Integers on purpose: the card, the JSON-LD, the "4 stars and up" filter and the SQL twin of the
 * filter must all agree on the same rounding, and floating point would disagree at exact halves (87/20).
 */
export function averageTenths(count: number, sum: number): number | null {
  if (count <= 0) return null;
  return Math.floor((20 * sum + count) / (2 * count));
}

/** Average from the product's counters, one decimal (4.3), or null when nobody has rated it. */
export function averageRating(count: number, sum: number): number | null {
  const tenths = averageTenths(count, sum);
  return tenths === null ? null : tenths / 10;
}

/** The thresholds of the rating filter in listings (URL `rating=4`). One today; add a number to offer more. */
export const RATING_FILTER_OPTIONS = [4] as const;
export type RatingFilterMin = (typeof RATING_FILTER_OPTIONS)[number];

/**
 * Whether a product passes "N stars and up": its DISPLAYED average (one decimal) is at least N, so a product that
 * shows 4.0 is never missing from "4 stars and up". 20 * sum >= (20 * N - 1) * count is the same test as
 * averageTenths >= 10 * N without division; the SQL in the listing repository is the twin of this line.
 */
export const meetsMinRating = (count: number, sum: number, min: number): boolean =>
  count > 0 && 20 * sum >= (20 * min - 1) * count;

/**
 * "Top rated" sort score: the average pulled towards a prior, so one 5-star review does not outrank 4.8 over 200
 * reviews. score = (sum + weight * mean) / (count + weight) with weight 5 and mean 4.0 (a store-wide guess that is
 * only used for ordering, never shown). Unrated products are not scored: they sort after every rated one.
 */
export const RATING_SORT_PRIOR = { weight: 5, mean: 4 } as const;
export function ratingSortScore(count: number, sum: number): number | null {
  if (count <= 0) return null;
  const { weight, mean } = RATING_SORT_PRIOR;
  return (sum + weight * mean) / (count + weight);
}

/** Shares of each star as whole percentages that always add up to 100 (largest remainder). Empty list when no ratings. */
export function distributionPercents(d: RatingDistribution): Record<1 | 2 | 3 | 4 | 5, number> {
  const stars = [5, 4, 3, 2, 1] as const;
  const total = stars.reduce((n, s) => n + d[s], 0);
  const out: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  if (total === 0) return out;
  const parts = stars.map((s) => ({ s, exact: (d[s] * 100) / total }));
  let used = 0;
  for (const p of parts) {
    out[p.s] = Math.floor(p.exact);
    used += out[p.s];
  }
  const order = [...parts].sort(
    (a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)) || b.s - a.s,
  );
  for (let i = 0; i < 100 - used; i++) out[order[i % order.length]!.s] += 1;
  return out;
}

export type ReviewView = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  language: Locale;
  reviewer: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: Date;
  edited: boolean;
  /** Only the author sees a hidden review. */
  status: "PUBLISHED" | "HIDDEN";
};

/** schema.org requires ratingValue within [1, 5] and a positive count; null means "emit no AggregateRating". */
export function aggregateRatingForJsonLd(
  count: number,
  sum: number,
): { ratingValue: number; reviewCount: number } | null {
  const avg = averageRating(count, sum);
  return avg === null ? null : { ratingValue: avg, reviewCount: count };
}

/** What the reviews of a product need to know about the person looking at them. */
export type ReviewViewer = {
  kind: "guest" | "unverified" | "visitor" | "buyer";
  own: { id: string; rating: number; title: string | null; body: string; hidden: boolean } | null;
  /** Reviews of this product the person marked as helpful. */
  helpful: string[];
};
export const REVIEW_GUEST: ReviewViewer = { kind: "guest", own: null, helpful: [] };

/** What "helpful" offers on one review: a button, an invitation to sign in, or (for its author) only the count. */
export const voteState = (v: ReviewViewer, reviewId: string): "own" | "guest" | "member" =>
  v.own?.id === reviewId
    ? "own"
    : v.kind === "guest" || v.kind === "unverified"
      ? "guest"
      : "member";
