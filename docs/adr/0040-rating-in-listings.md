# ADR 0040: Rating in listings (M8a-1b)

Status: Accepted (built in M8a-1b). Builds on reviews and the counters (ADR 0039) and the listing URL contract (ADR 0016).

## Context

M8a-1 put `reviewCount` and `ratingSum` on every product, kept by a trigger. This milestone reads them in listings and
search: a rating line on product cards, a "Top rated" sort and a "4 stars and up" filter. It was kept apart from
M8a-1 so that the URL contract, the SEO rules and their tests change once, on purpose.

## Decisions

1. **URL grammar.** One new filter parameter, `rating=<n>`, and one new sort value, `sort=rating`. `n` must be one of
   `RATING_FILTER_OPTIONS` (`[4]` today); any other value is dropped, like every other unknown parameter. The parameter
   sits after `sale` in the normalized query string. Offering "3 stars and up" later is a one-number change plus a message.
2. **"N stars and up" means the DISPLAYED average is at least N.** A product that shows 4.0 is never missing from the
   "4 stars and up" list. For that, the average is now rounded half up in INTEGER arithmetic (`averageTenths`,
   `floor((20 * sum + count) / (2 * count))`), which replaces a floating-point rounding that could go the wrong way at
   exact halves (87 over 20 is 4.35). The filter is `20 * sum >= (20 * N - 1) * count` with `count > 0`, the same test
   without division. `meetsMinRating` (TypeScript) and `ratedAtLeast` (SQL in `listing.repository.ts`) are twins; a DB test
   compares them on 20 boundary pairs and a unit test on every count to 80 and every sum.
3. **"Top rated" is a smoothed score, not the raw average.** `(sum + 5 * 4.0) / (count + 5)`: the average pulled towards a
   store-wide prior, so one 5-star review does not outrank 4.8 over 200 reviews. Unrated products are not scored and sort
   after every rated one. Ties: more reviews, then more views, then the id (stable pages, as for every sort). The score
   is only used for ordering and is never shown. `ratingSortScore` and `RATING_SCORE` in SQL are twins (DB test).
4. **No extra statements.** The "4 stars and up" facet count is one more part of the existing `UNION ALL`, counted
   disjunctively like the other facets (its own selection is ignored, every other filter applies). A request is still
   exactly three statements, asserted by a DB test with the filter and the sort on.
5. **SEO.** A rating filter or the rating sort is a "filter or non-default sort": `noindex, follow`, canonical to its own
   normalized URL, no hreflang, not in the sitemap, `rel="nofollow"` pagination. This follows from the existing rule
   (`activeFilterCount` and the sort check), so `listingSeo` did not change; unit and e2e tests pin it.
6. **Cards.** `ProductCardData.rating` is `{ average, count }` or `null`; the card shows stars, the average and the count
   only when rated. The text for assistive technology is one sentence ("Rated 4.5 out of 5 from 2 reviews"); the visible
   figures are `aria-hidden`. Stars on cards use the darker `link` orange (verified on card and page colours, two new
   contrast pairs), because brand orange on the light card colour fails 3:1. Brand-orange stars stay on `bg-background`.
7. **The sort control lists only the sorts that apply.** It listed all of them, so category pages offered "Most relevant"
   with no search term. It now uses `sortsFor(filters)`: relevance appears only on search pages.
8. **Digits.** The card uses the same number formatting as the product page's rating line (Arabic-Indic digits in
   Arabic). Prices keep Western digits.

## Consequences

- Every card on every page (home rails, related, recently viewed, listings, search) can show a rating with no extra query:
  the two counters ride on the existing listing row.
- A product with a single 4-star review is in "4 stars and up". There is no minimum number of reviews; add one here if
  the catalog gets many one-review products.
- The prior (weight 5, mean 4.0) is a guess. It only affects ordering; change `RATING_SORT_PRIOR` in `domain/review.ts`
  (and nothing else: SQL reads it from there).
