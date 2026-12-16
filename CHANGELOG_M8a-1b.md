# M8a-1b changelog (rating in listings and search)

No migration (the `prisma/` directory is identical to M8a-1). No new dependencies; `package.json` and the lockfile are
unchanged. No new environment variables.

- **Cards:** every product card shows stars, the average and the count when the product has reviews, nothing otherwise.
  Stars on cards use the darker link orange (two new contrast pairs, 66/66 pass).
- **Filter:** "4 stars and up" (`rating=4`) in the sidebar and the Filters drawer, with a count, a removable chip and the
  filter count. It means the displayed average is at least 4.0.
- **Sort:** "Top rated" (`sort=rating`), a smoothed score (one 5-star review does not beat 4.8 over 200), unrated last.
- **SEO and URLs:** both are noindex, self-canonical, no hreflang, not in the sitemap (existing rules; ADR 0016 amended).
  Unknown `rating` values are dropped. Details: ADR 0040.
- **Rounding:** `averageRating` rounds half up in integer arithmetic (it could be off at exact halves before), so the
  card, JSON-LD and the filter always agree.
- **Fix: sort control.** Category pages offered "Most relevant" with no search term; the control now lists only the sorts
  that apply (`sortsFor`).
- **Fix: signing in with a guest cart could show an empty cart (also in M8a-1).** A priced-cart request sent before the
  guest-cart merge finished came back empty, and the invalidation after the merge landed on that in-flight request
  without a new fetch, so the page stayed empty until a reload. A signed-in person's cart and badge count now wait for the
  merge (`cart-client.tsx`). Regression test `tests/e2e/cart-merge.spec.ts` (fails on M8a-1, passes now).
- **Fix: e2e global setup** restocks the whole budget bundle (every part), not only the GPU; the seed keeps a few units of
  some parts and a long-lived database ran out, leaving the place-order button disabled.
- **Messages:** English and Arabic (`Listing.sort.rating`, `Filters.rating`, `Filters.ratingUp`, `ProductCard.ratingLabel`);
  `docs/I18N_REVIEW.md` regenerated (Arabic machine-written).
- **Tests:** unit 1048 to 1056 (`review.test.ts` +3, `listing.test.ts` +5), test:db 642 to 651
  (`tests/db/listing-rating.db.test.ts` 9; the listing DB suite also covers the new sort and filter), e2e 1283 to 1344
  (`listing-rating.spec.ts` 12, `cart-merge.spec.ts` 1, two new matrix pages x 24 = 48 in the axe and responsive matrices).
- **Docs:** ADR 0040, ADR 0016 and 0039 amended, `docs/AUTH_MANUAL_TESTS.md` section 30, `docs/MANUAL_TEST_BACKLOG.md`,
  HANDOFF section 11s.
