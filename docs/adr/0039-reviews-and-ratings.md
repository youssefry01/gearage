# ADR 0039: Reviews and ratings

Status: Accepted (built in M8). Decision 4 is replaced by ADR 0054. Builds on the catalog (ADR 0014), orders (ADR 0033) and the limiter (ADR 0021).

## Context

The brief asks for reviews and ratings with a verified-purchase badge, one review per product per user, helpful votes,
admin moderation and a rating distribution, plus rating in structured data. Admin accounts and the dashboard arrive in
M9 to M11, so moderation can have a data model now but not a screen.

## Decisions

1. **Two tables, `review` and `review_vote`, and two counters on `product`.** `review` holds the rating (1 to 5), an
   optional headline, the text, its language (`en` or `ar`, detected from the letters, used only for `lang`), a status
   (`PUBLISHED` or `HIDDEN`), `moderatedAt`, `editedAt` and the usual timestamps. A unique index on
   (`productId`, `userId`) is the "one review per product per person" rule.
2. **The counters are derived by a trigger, never by application code.** `product.reviewCount` and `product.ratingSum`
   are recomputed from the published reviews of that product after every insert, delete, or change of rating or status.
   The average is `sum / count`. A CHECK keeps `count <= sum <= 5 * count`. A DB test recomputes from scratch after create,
   edit, hide, unhide, delete and account deletion. Listings, cards and JSON-LD read the counters, not a join.
3. **"Verified purchase" is not stored.** It is read each time: the reviewer has an order in status `DELIVERED` holding
   the product as a line or as a component of a bundle line. So it follows the order (a return or cancellation removes
   it), and it cannot drift. Cost: two indexed `EXISTS` per row on a page of ten.
4. **Anyone signed in with a verified email may review; the badge says who bought.** The alternative (only buyers may
   review) would make a new store look empty and hide the badge's meaning. Hiding that is a business decision.
5. **Publish at once, moderate after.** A review is `PUBLISHED` on save. Staff can set `HIDDEN` (with `moderatedAt`; a
   CHECK requires it); a hidden review is invisible to everyone but its author, who sees a note, and an edit does not
   re-publish it. The moderation screen is M11; until then a hidden review is set with SQL. Held-for-approval would
   make every review invisible until M11, which cannot be tested.
6. **Votes are "helpful" only**, one per account per review, never on one's own review (service check and a trigger),
   never on a hidden one. Voting again is a no-op; the button is a toggle. The helpful count is computed from the rows
   in the list statement (no stored counter to drift).
7. **The list is one statement.** Author name, helpful count, the viewer's own vote, the verified flag and the total come
   back together, so a page of ten is one query plus one small distribution query. Sorts: most helpful (default), newest,
   highest, lowest, each with a stable tie-break. Sort and page are plain links (`?rsort=`, `?rpage=`, `#reviews`).
   The product page's canonical URL ignores them.
8. **Privacy.** Reviews show the first name and the first letter of the last name ("Mona H."), never an email.
   Deleting an account deletes its reviews and votes (`ON DELETE CASCADE`), so erasure (M8) needs no extra step.
   Deleting one's own review is a hard delete. Review text is public once published.
9. **Rate limits per account:** 20 writes (save or delete) and 120 votes an hour, counted before any work. Like every
   non-auth policy they fail open; the unique index, the length CHECKs and the verified-email rule bound the damage.
10. **Limits:** headline up to 100 characters, text 10 to 2000 characters (counted as characters, so Arabic is fair),
    control characters refused, line breaks kept (one blank line at most). The same limits are in the Zod schema and in
    CHECK constraints.
11. **Structured data.** `AggregateRating` is added to the product's JSON-LD only when there is at least one published
    review, from the counters. Individual `Review` objects are not emitted yet (the list is paged; add if wanted).
12. **Bundles have their own reviews.** A bundle's reviews are not merged with its parts' and parts' reviews are not
    shown on the bundle (decision carried from the brief's open bundle items; revisit later).

## Consequences

- Rating on product cards, rating sort and the "4 stars and up" filter are NOT in this milestone. They read the same
  counters and come next (M8) so that the listing URL contract, SEO rules and their tests change once, on purpose.
  **Delivered in M8, see ADR 0040.** It also changed `averageRating` to round half up in integer arithmetic.
- Moderation, reporting a review and the admin screen are M11. Review of an unavailable product stays visible in
  "My reviews" but cannot be edited there (the product page is the place).
- The e2e matrices seed sample reviews with plain SQL on the local database only (`tests/e2e/reviews-seed.ts`);
  without a database connection the product pages simply show the empty state.
