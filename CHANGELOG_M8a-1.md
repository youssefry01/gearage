# M8a-1 changelog (reviews and ratings)

One migration: `20261213000000_reviews` (hand-written, see the note at its top). No new dependencies; `package.json` and
the lockfile are unchanged. No new environment variables.

- **Schema:** `review`, `review_vote`, enum `ReviewStatus`, `product.reviewCount` and `product.ratingSum`; a trigger keeps
  the counters, a guard stops a review moving to another product or author, a trigger refuses a vote on one's own review.
- **Product page:** rating line under the title (stars, average, count, link to the reviews), a reviews block (summary
  bars, the reviewer's own panel, four sort links, ten reviews a page, helpful buttons), `AggregateRating` in JSON-LD.
  The block streams behind Suspense; the page keeps its canonical URL.
- **Write, edit, delete:** native radio stars (44px targets), headline, text with a live character counter, translated
  errors, a calm status line, inline delete confirmation. Signed-out visitors see a sign-in link; unverified emails a note.
- **Helpful votes:** toggle with `aria-pressed`, live count, rolls back with a message if refused.
- **Account:** `/account/reviews` ("My reviews"), added to the account menu (last item).
- **Rules and limits:** `src/domain/review.ts` (pure), `review.service.ts`, `review.repository.ts`, three authed actions,
  rate-limit policies `review.write.user` (20/hour) and `review.vote.user` (120/hour).
- **Messages:** `Reviews` and `Account.reviews` in English and Arabic (Arabic machine-written; `docs/I18N_REVIEW.md` regenerated).
- **Tests:** unit 1028 to 1048 (`src/domain/review.test.ts` 20), test:db 617 to 642 (`tests/db/review.db.test.ts` 25),
  e2e 1252 to 1283 (`reviews.spec.ts` 7, plus `/account/reviews` in the axe and responsive matrices 24; seeded matrix reviews).
- **Contrast:** stars sit on the page background (orange on the light card colour is 2.89:1, below 3:1), 62/62 pairs pass.
- **Docs:** ADR 0039, `docs/AUTH_MANUAL_TESTS.md` section 29, `docs/MANUAL_TEST_BACKLOG.md`, HANDOFF section 11r.
