# ADR 0032: Promo codes (M6a-3)

Status: accepted (built with the owner's standing rules; the open choices are in HANDOFF section 16, item 30).
Related: ADR 0008 (stock locks), ADR 0010 (bundles), ADR 0030 (shipping), ADR 0031 (cart).

## Context

The cart (ADR 0031) prices lines and estimates delivery. Promo codes must reduce the goods total, feed the discounted
figure to the free-shipping threshold, and later (M6b) be redeemed inside the order transaction without ever letting
two orders take the last use. Orders do not exist yet, so M6a-3 builds the rules, the tables, the read-only check the
cart makes, and the redemption functions the order transaction will call, and proves all of it against real PostgreSQL.

## Decisions

1. **Shape.** `promo_code` (kind PERCENT or FIXED, `value` in basis points or piastres, optional `minOrder`, optional
   `maxDiscount` for percentages only, `startsAt`, `expiresAt`, `usageLimit`, `perUserLimit`, `isActive`),
   `promo_code_category` (restriction to categories and their descendants) and `promo_redemption` (one row per order that
   used a code). Money is integer piastres. Every invariant that can be a CHECK is one (code shape, value range, cap only
   on percentages, window, limits, amounts). Migration `20261129000000_promo_codes` is hand-written (the schema engine is
   not downloadable in the sandbox): run the drift check.
2. **One code per order.** No stacking. A code is a percentage (with an optional cap) or a fixed amount.
3. **Eligibility** (`src/domain/promo.ts`, pure). PERCENT never discounts a BUNDLE (the bundle price already is a
   discount). FIXED is an order-level amount and may include bundles. Gift cards and digital goods are never discounted by
   any code. A category restriction matches the category and its descendants by path (`peripherals` matches
   `peripherals/mice`, not `peripherals-extra`). Codes apply to the price a line is sold at (sale prices included).
4. **Minimum order** is compared with the ELIGIBLE subtotal (the goods the code applies to), after sale prices and
   before delivery. A bundle therefore does not count toward a percent code's minimum.
5. **No enumeration: one generic failure.** For every reason (unknown, malformed, inactive, not started, expired, used up,
   used by you already, below the minimum, nothing eligible) the API answers `{ status: "rejected" }` and the UI shows one
   sentence. The reason is logged as a reason code only. Tests assert the responses are byte-identical. The cost is a less
   specific message for a shopper below a minimum; the sentence tells them to check the code, its dates and its
   conditions. Typed input that cannot be a code gets the same answer without a lookup.
6. **Dates are UTC instants.** The code works from `startsAt` (inclusive) until `expiresAt` (exclusive). No time zone logic
   anywhere; the clock is injected for tests.
7. **The discounted total reaches delivery.** `withPromoDiscount` is the one place `goodsTotal` changes (`subtotal`
   stays the figure before the code); `deliveryFor` in `cart.service.ts` receives the discounted total, so the
   free-shipping threshold (`>=`, ADR 0030) is compared after the code. Tested at the threshold, one piastre either side.
8. **Discount arithmetic.** Percentage of the eligible subtotal (basis points, half away from zero), capped, then never
   more than the eligible subtotal, never zero. The discount is split across the eligible lines by `allocate` (largest
   remainder) so the shares add up exactly; M6b snapshots a share per line, and a bundle line's share is then allocated to
   its components for refunds and invoices.
9. **Limits are read at apply and COUNTED at order creation.** Applying counts and reserves nothing. `redeemPromo(tx, ...)`
   (called by M6b, today only by tests) locks the code row `FOR UPDATE`, re-reads the code, counts the uses that are not
   released, re-evaluates against the lines being bought, and inserts the redemption (`orderId` is unique: one code per
   order and a retry cannot double count). Concurrency tests prove exactly N of many succeed. A per-person limit applies
   to a signed-in person only (the apply check skips it for a guest; checkout requires an account, so it always runs
   there). `releasePromo(tx, orderId)` gives a use back when an order is cancelled or never paid; it is idempotent.
   **Lock order for M6b: inventory rows first (ADR 0008, ascending product id), then the promo row.**
10. **Where the code lives.** Device-only `localStorage` key `cart.promo` (the code in upper-case form), for guests and
    signed-in people alike, like `cart.governorate`; it is sent as the `promo` query of `GET /api/cart` and re-checked on
    every view. A code the server refuses is dropped from the browser (so it is not re-checked on every refresh) and the
    one generic message stays until the shopper types or removes. M6b takes the code from the client again and
    re-evaluates inside the order transaction; nothing here is trusted.
11. **Rate limits.** Every priced-cart request carrying a code counts against `cart.promo.ip` (60 per 10 minutes) and,
    for a signed-in person, `cart.promo.user` (200 per hour). The limiter has no "count failures only", so successes count
    too, and the budget leaves room for changing quantities with a code on. Both fail OPEN like the rest of the cart (a
    code carries a capped value and the limits are enforced at order creation whatever happens here). Over a budget the
    cart still loads and only the code check answers `rate_limited`. The lookup is one indexed read by the unique code.
12. **Seed.** `prisma/seed/data/promo-codes.ts` is inserted (idempotent, drift repaired, category links created never
    deleted, redemptions never touched). The codes are illustrative test codes (launch blocker 2).
13. **Safety nets.** A used code cannot be deleted (RESTRICT; deactivate it). A category cannot vanish from under a
    restricted code (RESTRICT), because the code would silently become a store-wide code. Deleting an account keeps the
    global count (`userId` SET NULL).

## Not built (on purpose)

- Admin screens for codes (M11); the seed or SQL is the only way to create one until then.
- Calling `redeemPromo` and `releasePromo` (M6b and the cancel flow).
- A code in the cookie policy (launch blocker 8 now lists `cart.promo`).
- Stacking, buy-X-get-Y, free-shipping codes, per-product restrictions (only categories), first-order-only codes.

## Consequences

The cart view type gained `promo` and the totals gained `subtotal` and `promoDiscount`; `CartProduct` gained
`categoryPath`. Redemption and release are tested but unused until M6b, so their first real exercise is the order
transaction: M6b must call them in the order above and snapshot the per-line shares.
