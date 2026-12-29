# Changelog

What each milestone added, newest first. The milestones are listed in [HANDOFF.md](HANDOFF.md#2-milestones); how each was checked is in [docs/HISTORY.md](docs/HISTORY.md).

## M14 — New look (2026-12-29)

- **Calmer and smaller** (ADR 0052): black, white and grey, with orange kept for the logo, the cart count and the running slide. Discounts are black tags. Text, pictures and page width are sized for a normal desktop screen instead of filling it.
- **Home page:** a slider with a pause button, categories as icons, five products per row and brands with their marks.
- **Cart preview:** pointing at the cart shows what is in it, with links to the cart and the checkout. Quantities can be changed and products removed right there.
- **Quantity** is one control everywhere: minus, a number that can also be typed, and plus. Product cards have it too, next to "Add".
- **Sections** are easy to tell apart: open rows and flat blocks take turns, on the home page and on product pages.
- **The slider** has no end in either direction, and can be pulled with the mouse as well as swiped.
- **Buttons, menus, tabs and status labels** have one modern style in the store and the back office.
- **Product page in tabs:** Description, Specifications and Reviews (and what a bundle contains), with a bar that stays in view. Links to the reviews open the right tab, and a product nobody described starts with its specifications.
- **Gallery:** several pictures to swipe or pull with the mouse, round and round, a strip of small ones, and a large view that opens by pressing the picture, with the same strip.
- **Descriptions** in both languages for 36 more products, with lists and small headings, and feature sheets for three products.
- **Product page:** a smaller picture, one clear button, and one full-width panel when there are no reviews yet. A bundle shows the photos of its parts.
- **Empty pages, errors and "not found"** share one centred design.
- **Reviews** are written by customers who received the product (ADR 0054). Everyone else reads when they can write one.
- **Account menu:** My account, Orders and Sign out, plus the back office for an administrator. The rest are tabs of the account pages.
- **Light and dark** fade into each other.
- **Product editor:** a preview of the long description, a button that makes a picture the main one, a choice between space around a picture and edge to edge, and small pictures in the showcase. A new picture no longer discards what was typed but not saved.
- **Shop similar:** a product's key specifications and tags open the products that share them (ADR 0056).
- **Pausing orders** for one product, many, or the whole store, with a message of the owner's own (ADR 0055).
- **Search engines:** the sitemap tells when products changed and lists their photos, large picture previews are allowed, shared links show the product, and Settings has a place for Google's ownership code.
- **Visitors** in the back office: people per day, where they come from, the most viewed pages and searches that found nothing. Counted without cookies (ADR 0057).
- **The wishlist heart** answers a press with a small jump and a ring.
- **Drawn placeholders** are quiet lines on white, so they sit next to real photos.
- **Fixed:** the comparison bar showed no pictures on the hosted store, and ten pages had the home page's title in search results.
- **Fixed:** swiping back on the first product picture left the page, saving a product without a price failed without saying why, and importing official pictures again would have undone changes made in the back office.
- **Fixed:** many boxes had square corners because their style did not exist, the agreement sentence at checkout broke into columns, and the review summary showed more filled stars than the rating.

## M13 — Hardening (2026-12-28)

- **Content Security Policy.** Account, checkout and admin pages trust only scripts with that answer's nonce. Cached public pages allow no script, frame or picture from an origin that is not listed. Plus HSTS, frame, referrer and permission headers (ADR 0049).
- **Error reporting** to Sentry without an SDK, off unless `SENTRY_DSN` is set, with addresses and long numbers removed.
- **Statistics** (Vercel Web Analytics) load only when switched on and after the visitor agreed.
- **Product pictures in Supabase Storage** for hosts with a read-only disk (ADR 0048), checked at startup. `npm run db:seed:demo` fills an empty hosted database with the sample catalog.
- **Product feed** for Google Merchant Center in both languages, an app manifest, and swipeable product rows on the home page.
- **Shopping flow** (ADR 0050): add to the cart from any product card, a small panel that confirms it, and a buy bar on phones.
- **Home page:** products with a photo come first in every row (each row still shows the same products), and a PC bundle is shown by the photos of its parts.
- **Official product pictures** for 37 products on the hosted demo, from Open Icecat, with its notice under each one (`npm run hosting -- pictures`). They are not part of this repository.
- **Picture credits:** the product page names the owner, the source and the licence of a picture, and the product editor has fields for them. The catalog itself uses drawn placeholders again.
- **Quieter header:** one link to the other language and one icon for the theme.
- **Online as a demo** at [gearage-store.vercel.app](https://gearage-store.vercel.app). A release with a wrong database or picture address is stopped before it is built.
- **Fixed:** the refund form refused the payment service's own reference when it contained a long number.
- **Clearer for visitors:** the Deals page is called Deals, the store's first information line also shows on phones, filter and sort share one row there, and the contact page only lists other ways to reach the store when there are any.
- **Jobs no longer wait for an outside schedule:** visits start overdue ones, and an unpaid order whose time is up is closed when it is opened (ADR 0007).
- **Card refunds record themselves** (ADR 0051): a refund made in Paymob closes the order and emails the customer. Anything unclear is shown to staff with the amount filled in.
- **Paymob test mode,** proven with a real test payment on the hosted demo: the checkout says when no real money moves and which test card works. Test and live keys cannot be mixed, and live keys are refused while the catalog is a demo.
- **Guided hosting:** `npm run hosting` prepares the settings, checks the accounts, creates the tables and the picture bucket, and names the first administrator. Connections to Supabase are encrypted and verified, and its public data API is shut out of the tables.
- Dependency updates are proposed monthly.

## M12 — Trust pages (2026-12-28)

- Terms, privacy, cookies, returns, shipping and warranty pages; contact form; questions and answers; about; branches with opening hours and a map that loads only when asked; newsletter with confirmation by email.
- **Serial numbers** per unit on an order, found by search, and the end of the warranty on the customer's order page.
- Every "coming soon" page is gone: each link in the store leads to a real page.

## M11 — Running the store (2026-12-28)

- Back office screens for promo codes, shipping zones, customers, reviews, messages, newsletter, branches, questions, store settings, staff and the activity log.
- **Versioned legal texts** (ADR 0047): drafts, a comparison with the live text, preview, scheduled publishing, and versions the database refuses to change. Every new version of the terms or the privacy policy asks customers to agree again; an important one is announced by email two weeks ahead. Each agreement is stored with a hash of the text.
- Contact messages, newsletter and agreements are part of the data export and of account deletion.

## M10 — Catalog and PC Builder (2026-12-28)

- Products, bundles with live price and margin, pictures (re-encoded on upload), showcase blocks, categories with their specs, brands, tags, and CSV import with a check before anything is saved. Renamed products redirect from their old address.
- **PC Builder:** choose parts and see at once whether they fit. The build lives in the address, so it can be shared, and goes into the cart in one step. Product and bundle pages open it with their parts chosen.

## M9 — Back office (2026-12-28)

- Roles, sign-in in two steps with a code app and recovery codes, and an activity log that cannot be edited (ADR 0046).
- Orders from new to delivered with tracking, cancellation, refused parcels, returns, refunds, packing slips, stock counts with reasons, a daily low stock email and an overview with sales.

## M8 — After the order

### Invoices and credit notes

**One migration**, hand-written: `20261227000000_invoices`. No new dependencies; `package.json` and the lockfile are
unchanged. No new environment variables. Rules: ADR 0045.

- Bilingual invoice at `/account/orders/[orderId]/invoice`, credit note at `.../credit-note/[returnNumber]`, owner only.
  "Print or save as PDF" through the browser.
- Issued at delivery and on each received return; immutable in the database.
- A "Documents" box on the delivered order's page. Documents are listed in the data export.
- `npm run ops -- seller show | seller set <file.json>`.
- Print styles: a page with a document prints it alone, in light colours (`src/design/css.ts`, `globals.css`).

### Returns, refunds, cancelling a paid order

**One migration**, hand-written: `20261226000000_returns_refunds`. No new dependencies; the lockfile is unchanged
(`package.json` gains the `ops` script only). No new environment variables. Rules: ADR 0044.

- Returns from a delivered order (`/account/orders/[orderId]/return`): 14 or 30 days, per part, bundles whole on a
  change of mind; the shopper can cancel an open request.
- Refunds are recorded after they are sent; a recorded refund clears `refund_owed`, double charges included. New payment
  status REFUNDED.
- A paid PENDING order can be cancelled (restock, REFUND_DUE, email). Late payments and sold-out card orders get the
  cancellation email too.
- Returns and refunds are in the data export; `return_request` is in `USER_LINKED_TABLES`; new blocker `open_return`.
- Staff command `npm run ops` until M9. Emails `return-update` and `refund-sent` (English and Arabic).
- CI e2e runs in two shards, jobs `e2e (1)` and `e2e (2)`.
- Tests changed because the rules changed: paid orders are now cancellable (`order.test.ts`, `payment.db.test.ts`,
  `card-payment.spec.ts`, which also has `test.slow()` now that it covers both flows).

### Status diagnostics, cancellation email, notification choices

**One migration** (hand-written, see below). No new dependencies: `package.json` and the lockfile are unchanged. No new
environment variables. M8 was split: this is 2a; the wishlist and back-in-stock alerts are M8.

- **Status page diagnostics (docs/HISTORY.md issue 216).** The "down" in the full run was not reproduced and its cause is NOT found.
  The failing test now names it next time: `status.spec.ts` keeps its assertion but its message lists every row's state and
  the counts behind email and payments (`tests/e2e/status-diagnostics.ts`, counts only, local database only), and the server
  logs one `status_not_operational` line with a reason per row (probe timeout or slow, sent / failed / overdue emails,
  payment attempts without a gateway session, anomalies). Nothing new reaches the public endpoint. No data is cleared and
  nothing is weakened. What was checked and what was not is in docs/HISTORY.md section 11t.
- **Cancellation email.** New template `order-cancelled` (English and Arabic), queued in the same transaction that closes the
  order, dispatched after the commit. Sent when the shopper cancels and when the expiry sweep closes an unpaid card order
  (reason `unpaid`). Number, reason and link only. A card order never says "nothing was charged" (a payment may be in
  flight). Not built: the email for a PAID order cancelled for lack of stock (needs refund wording, M8).
- **Notifications page** `/account/notifications` (new account section, side menu and header menu): what is always sent
  (orders, security) in words, the one choice (news and offers, off by default) with one Save and a status announcement,
  and the last ten changes of that choice with date, time (Cairo, page language) and where it was made. Noindex.
- **Marketing consent editing.** `setMarketingConsentAction` (signed-in session, per-account budget 20 an hour, per-IP
  budget of the other account actions). Idempotent. `marketingConsentAt` now means "last granted" and is empty while off.
- **Migration `20261216000000_consent_history`** (hand-written): enums `ConsentKind`, `ConsentSource`; table
  `consent_event` with an index and a cascading foreign key; CHECK `user_marketing_consent_at_check`; a trigger that records
  the registration choice and every change of `marketingConsent`; a backfill of one row per existing account. Run
  `npx prisma migrate dev` and the drift check (commands in the delivery message).
- **Messages:** English and Arabic (`Email.orderCancelled`, `Account.notifications`, `Account.nav.notifications`);
  `docs/I18N_REVIEW.md` regenerated (Arabic draft).
- **Tests:** unit 1061 (`render-order-cancelled.test.ts` +5), test:db 662 of 662 (`notifications.db.test.ts` 9; cancel email cases in `order.db.test.ts`, an assertion in
  `payment.db.test.ts`), e2e 1372 listed (`notifications.spec.ts` 4, notifications page in the axe and responsive
  matrices 24, the cancel e2e now reads the email).
- **Docs:** ADR 0041, HANDOFF (sections 1, 6, 11t, 16 item 39, issues 215 to 220), `docs/AUTH_MANUAL_TESTS.md` section 31,
  `docs/MANUAL_TEST_BACKLOG.md`.

### Rating in listings and search

No migration (the `prisma/` directory is identical to M8). No new dependencies; `package.json` and the lockfile are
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
- **Fix: signing in with a guest cart could show an empty cart (also in M8).** A priced-cart request sent before the
  guest-cart merge finished came back empty, and the invalidation after the merge landed on that in-flight request
  without a new fetch, so the page stayed empty until a reload. A signed-in person's cart and badge count now wait for the
  merge (`cart-client.tsx`). Regression test `tests/e2e/cart-merge.spec.ts` (fails on M8, passes now).
- **Fix: e2e global setup** restocks the whole budget bundle (every part), not only the GPU; the seed keeps a few units of
  some parts and a long-lived database ran out, leaving the place-order button disabled.
- **Messages:** English and Arabic (`Listing.sort.rating`, `Filters.rating`, `Filters.ratingUp`, `ProductCard.ratingLabel`);
  `docs/I18N_REVIEW.md` regenerated (Arabic draft).
- **Tests:** unit 1048 to 1056 (`review.test.ts` +3, `listing.test.ts` +5), test:db 642 to 651
  (`tests/db/listing-rating.db.test.ts` 9; the listing DB suite also covers the new sort and filter), e2e 1283 to 1344
  (`listing-rating.spec.ts` 12, `cart-merge.spec.ts` 1, two new matrix pages x 24 = 48 in the axe and responsive matrices).
- **Docs:** ADR 0040, ADR 0016 and 0039 amended, `docs/AUTH_MANUAL_TESTS.md` section 30, `docs/MANUAL_TEST_BACKLOG.md`,
  docs/HISTORY.md section 11s.

### Reviews and ratings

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
- **Messages:** `Reviews` and `Account.reviews` in English and Arabic (Arabic draft; `docs/I18N_REVIEW.md` regenerated).
- **Tests:** unit 1028 to 1048 (`src/domain/review.test.ts` 20), test:db 617 to 642 (`tests/db/review.db.test.ts` 25),
  e2e 1252 to 1283 (`reviews.spec.ts` 7, plus `/account/reviews` in the axe and responsive matrices 24; seeded matrix reviews).
- **Contrast:** stars sit on the page background (orange on the light card colour is 2.89:1, below 3:1), 62/62 pairs pass.
- **Docs:** ADR 0039, `docs/AUTH_MANUAL_TESTS.md` section 29, `docs/MANUAL_TEST_BACKLOG.md`, docs/HISTORY.md section 11r.

## M7 — Card payments and status

### The status page

No migration. No new dependencies; `package.json` and the lockfile are unchanged. No new environment variables.

- **Page:** `/en/status` and `/ar/status`: overall banner, five services (website, ordering and search, store data, email,
  payments), each with an icon and a word, the check time in Cairo time, a skeleton while loading and a "Try again" state.
  Static shell, `noindex`, breadcrumbs, polls once a minute while the tab is visible.
- **Contract:** `/api/status` now returns five components. Email and payments are derived from the outbox and the payment
  tables, never from a live Brevo or Paymob call (ADR 0038). Cache 60 seconds in memory and at the CDN (was 30).
- **Pure rules:** `emailState`, `paymentsState` and their thresholds in `src/domain/status.ts`.
- **Repository:** `src/server/repositories/status.repository.ts` (three small counts per component, no row content).
- **Tests:** unit 1015 to 1028, test:db 609 to 617 (`tests/db/status.db.test.ts`), e2e 1214 to 1252
  (`status.spec.ts` 14, plus `/status` in the axe matrix 4 and the responsive matrix 20). `waitForPageContent` waits for the board.
- **Docs:** ADR 0038, `docs/AUTH_MANUAL_TESTS.md` section 28, `docs/MANUAL_TEST_BACKLOG.md`, docs/HISTORY.md section 11q.
- **Routes:** `status` moves from the "coming soon" list to the real pages.

### Card payment screens

No migration. No new dependencies; `package.json` and the lockfile are unchanged. No new environment variables.

- **Checkout:** Cash on Delivery (first) or "Pay by card" when a gateway is configured; the place Server Action takes
  `paymentMethod`, places the card order, opens the gateway session and returns its address (or null: the order is kept
  and the payment-return page offers Pay now).
- **Pages:** `/[locale]/checkout/payment-return/[orderId]` (re-reads the order, ignores the query, polls gently) and the
  development-only `/[locale]/checkout/mock-gateway/[paymentId]` (404 unless the gateway is the mock; pays through the signed
  path). The confirmation page now handles card orders.
- **Order pages:** "Waiting for payment" badge and panel, Pay now, card wording, no cancel for a paid card order.
- **Pure rules:** `src/domain/payment-view.ts`.
- **Docs:** ADR 0037, `docs/PAYMOB_SANDBOX.md` (the first real payment), manual tests section 27.
- **Tests:** +17 unit (1015), +7 DB (609), +7 card-payment e2e and 72 matrix entries for three new pages (1214 listed).

### Card payments core

One migration (`20261205000000_payments`, hand-written; run `npx prisma migrate dev`, then the drift check). No new
dependencies; `package.json` and the lockfile are unchanged. **M7 was split** (see docs/HISTORY.md item 181): this delivery is the
backend; **M7** adds the checkout card option, the in-app mock gateway page, the payment-return page, card wording on
the order pages, and e2e/axe/responsive coverage in both languages.

- **Gateway:** Paymob (Intention API + Unified Checkout) behind `PaymentProvider`; a `mock` gateway for development and
  tests (always selected in test mode, refused in production); `PAYMENT_PROVIDER` off by default (Cash on Delivery only).
- **Webhook:** `POST /api/webhooks/payments/[provider]`: signature first (401), 404 for any gateway that is not configured,
  400/413 for junk, 200 for every verified event, 5xx only when something really failed.
- **State machine:** pure `decideCallback` in `src/domain/payment.ts`. Idempotent per (provider, event id). Amount and
  currency must match. Late, double, after-cancel and unfulfillable payments each have a defined outcome (ADR 0036).
- **Orders:** `placeCardOrder` (stock held 30 min, promo counted, no email), `startCardPayment`, a paid card order cannot be
  cancelled by the shopper (refunds are M8), cancelling an unpaid one restocks nothing, `expire-unpaid-card-orders` job.
- **Schema:** `PaymentStatus` gains `AWAITING`, `ABANDONED`, `REFUND_DUE`; tables `payment` and `payment_event` with CHECKs and
  guard triggers (amount fixed, succeeded is final, events append-only, nothing deleted).
- **Email:** the order confirmation says "Paid by card" for card orders and is sent when payment is confirmed.
- **Tests:** +38 unit (998), +32 DB (602), +4 e2e (1135 listed; the webhook spec needs no browser).

## M6 — Cart, checkout and orders

### Order history, order page, cancel

One migration (`20261204000000_order_tracking`, hand-written; run `npx prisma migrate dev` then the drift check). No new
dependencies; `package.json` and the lockfile are unchanged.

- **`/[locale]/account/orders`**: the person's orders, newest first, ten to a page (`?page=N`), each card one link with
  number, date, status, item summary and total; empty state; a page past the end goes to the last page.
- **`/[locale]/account/orders/[orderId]`**: status, placed date, status timeline, tracking when present, items (a bundle
  with its parts), totals, delivery address and ETA, payment. Owner-only (404 otherwise), noindex.
- **Cancel** for PENDING orders: inline confirmation with the safe choice focused, the `order.cancel.user` limit, a calm
  message when the order has just moved on.
- **Orders** in the account menus; **My orders** on the confirmation page.
- **Order tracking columns** (`trackingCarrier`, `trackingNumber`) and the updated snapshot guard.
- **Service:** `listMyOrders` is now numbered pages (`{ orders, total, page, pages }`); the line titles feed the list.
- **Shared:** `PageLinks` (the catalog's numbered pagination, now also used by the order list).
- **Tests:** unit +12 (`order-view`), DB +5 (tracking guard, numbered pages, e2e helpers), e2e +8 specs and +48 matrix
  entries (list and order page in both languages, 10 viewports, light and dark); e2e restock/advance/clone helpers.
- **Docs:** ADR 0035, docs/HISTORY.md section 11n and item 33, manual tests section 25.

### Checkout, confirmation page and email

No migration. No new dependencies; `package.json` and the lockfile are unchanged.

- **Checkout page** `/[locale]/checkout`: address pick or add, Cash on Delivery, items priced by the server for the chosen
  address, terms checkbox, order summary (estimate labelling kept), Place order. Guests are sent to sign in and back.
- **`placeOrderAction`** (`authedAction`, `checkout.ip`): strict input, idempotency key once per page load, every refusal
  mapped to one calm message; figures that changed send the shopper back to the cart with the reason.
- **Confirmation page** `/[locale]/checkout/confirmation/[orderId]`: owner-only (404 otherwise), noindex, the order's snapshot.
- **Confirmation email** (`order-placed`, EN and AR): queued in the order's own transaction, sent after the commit.
- **Cart:** the disabled button is a real link (sign-in first for guests); the cart shows why checkout sent you back.
- **Fix to M6:** same-key races now return the existing order instead of `cart_empty`; stock shortages carry
  `issue: "insufficient_stock"`.
- **Audit fixes:** 44px address radios, no paragraphs inside `<dl>`, ellipsis on loading text, tabular figures.
- Tests: 21 unit, 5 DB (565 total), 31 e2e including matrix entries (about 1075 total); global setup saves one address for
  the matrix account.
- Docs: ADR 0034, docs/HISTORY.md section 11m, AUTH_MANUAL_TESTS section 24, MANUAL_TEST_BACKLOG, I18N_REVIEW regenerated.

### Orders core (no UI)

M6 was split: this delivery is the order core, M6 adds the checkout screens, confirmation email and order history.

#### Added

- Migration `20261201000000_orders` (hand-written): `customer_order`, `order_item`, `order_item_component`, `order_status_event`; enums; the foreign keys on `promo_redemption.orderId`, `stock_reservation.orderId`, `inventory_adjustment.orderId`; CHECKs; a deferred totals trigger; snapshot-immutability guards; order numbers from 100001.
- `src/domain/order.ts` (status machine, snapshot builder with per-component allocation of price, promo and VAT), `src/domain/legal.ts`.
- `order.repository.ts`, `order.service.ts`: `placeCodOrder` (one transaction: cart lock, fresh pricing, promo under lock, delivery from the discounted goods total, stock, cart clear, idempotency key, `expectedTotal`), `cancelOrderByCustomer`, `listMyOrders`, `getMyOrder`.
- Rate-limit policies `checkout.user`, `checkout.ip`, `order.cancel.user`.
- ADR 0033, HANDOFF sections 1, 11l, 16 (item 31), manual tests section 23.

#### Changed

- DB tests that invented order ids use `seedOrderPool()` / `poolOrderId()`.

#### Tests

- 17 unit tests, 30 DB tests (concurrency included). Totals: 927 unit, test:db 560. e2e unchanged (expect 1044).

### The promo engine

Promo codes (ADR 0032): percent (basis points, optional cap) and fixed, one code per order, bundles excluded from percent codes, gift cards and digital goods never discounted, optional category restriction, UTC dates, global and per-person limits read at apply and COUNTED at order creation (M6). One generic failure for every reason (no enumeration). The discounted total now feeds the free-shipping threshold.

New: `prisma/schema/promo.prisma`, migration `20261129000000_promo_codes` (**hand-written: run the drift check**), `src/domain/promo.ts`, `promo.repository.ts`, `promo.service.ts` (`checkPromo`, `redeemPromo`, `releasePromo`), the promo box in the cart summary (`promo-box.tsx`, `promo-store.ts`, device-only `cart.promo`), `cart.promo.ip` and `cart.promo.user` rate limits (fail open), seeded sample codes, ADR 0032, manual tests section 22.

Changed: `CartTotals` gained `subtotal` and `promoDiscount` (`goodsTotal` is after the code); `CartView` gained `promo`; `CartProduct` gained `categoryPath`; `GET /api/cart` accepts `promo`; two new cart states in the a11y and responsive matrices.

Tests: 37 new unit (34 in `domain/promo.test.ts`, 3 for `withPromoDiscount`), 33 new DB (30 in `tests/db/promo.db.test.ts`, 3 promo seed tests), 62 new e2e (14 in `promo.spec.ts`, 48 matrix entries). Expected: unit 910, test:db 530, e2e 1044.

Fixed after the first full local run (no new test count): the responsive and axe matrices now wait for the filled cart's content before measuring (`waitForPageContent`); product-title links in cart lines are 44px targets, the "Sign in" hint link is an `inline-link`, and the promo input no longer widens the summary on 320px and 360px screens. Expected counts unchanged: unit 910, test:db 530, e2e 1044.

### The cart

Server cart for signed-in people (`cart`, `cart_item`, migration `20261128000000_cart`, hand-written: run the drift check), localStorage guest cart (ids, quantities, price last seen), merge at sign-in (larger quantity, capped by stock and 10, 50 lines max, idempotent), live stock with no reservation, price and stock notes with "Got it", TanStack Query, cart page with order summary and a delivery estimate per governorate, five `authedAction`s, `GET /api/cart` and `/api/cart/count`, four fail-open rate-limit policies. ADR 0031. Header cart link uses screen-reader text for its name (axe label-in-name). Shell badge tests now use UUID ids (input is sanitized). New dependency `@tanstack/react-query` 5.107.1 (exact). `package.json` otherwise unchanged; keep the `effect` 3.22.1 override.

Tests: 30 new unit (domain/cart, store), 32 new DB (`tests/db/cart.db.test.ts`), 41 new e2e (17 in `cart.spec.ts`, 24 matrix entries for `/cart?filled=1`). Expected: unit 873, test:db 497, e2e 982.

### Shipping zones, plus issue 124

M6 was split: M6 shipping (this milestone), M6 cart, M6 promo engine.
No new dependencies and no new env vars (`package.json` and the lockfile are unchanged; the `effect` override
is recorded in docs/HISTORY.md issue 132). **One migration, hand-written (the Prisma schema engine was not
available when it was written): `20261126000000_shipping_zones`. Run the drift check after applying it.**

- **Shipping zones** (ADR 0030): tables `shipping_zone` and `shipping_zone_governorate` (a governorate is in at most one
  zone: its code is the primary key). Flat fee per zone in piastres, delivery estimate in working days, CHECK
  constraints on all of it.
- **Quote**: pure `quoteShipping` (free at exactly the threshold, no free shipping when the setting is missing, unknown
  code and "no active zone" are distinct answers) and `quoteShippingFor` (reads the zone and the StoreSetting
  `shipping`; a database error throws instead of defaulting a fee). `findUncoveredGovernorates` for the admin later.
- **Seed**: six zones, 27 links and the free-shipping threshold (5,000 EGP, illustrative), idempotent.
- **Fixed**: the seed said `faiyum`, the address book `fayoum`; the seed list is now derived from the address book's.
- **Issue 124**: the catalog filter rail and the product gallery use `--header-sticky-h` (1rem below the real header)
  instead of the fixed `lg:top-24`; new e2e `tests/e2e/sticky.spec.ts` (EN and AR, 1024/1280/1440px).
- Docs: ADR 0030, SEEDING.md, HANDOFF (section 11i, items 126 to 134, items 24 to 26), manual tests section 20,
  `docs/MANUAL_TEST_BACKLOG.md`.
- Not built on purpose: any UI for shipping (the cart in M6 shows an estimate), the admin editor (M11).

## M5 — Accounts

### Address book, plus the header-height variable and the cancel/undo answer

No new dependencies (`package.json` and the lockfile are unchanged). **One migration, hand-written (the Prisma schema
engine was not available when it was written): `20261117000000_address_book`. Run the drift check below.**

- **Address book** (ADR 0029): `/account/addresses` inside the account shell and in the header menu, with a card on the
  overview. Add, edit, set default, delete (inline confirmation). Fields: label, recipient, mobile, governorate (27, static
  data, stored as a code), city, area, street, building, floor, apartment, landmark. Up to 10 per account, exactly one
  default, the first is the default. English and Arabic (RTL).
- **Follow-up (a):** the header publishes `--header-sticky-h` (its measured, stuck height); the account side menu and
  `scroll-padding-top` use it instead of the fixed `lg:top-36`. Unit tests for the measurement and an e2e test that the menu
  sits 1rem below the real header at 1024, 1280 and 1440px and that the variable follows a resize.
- **Follow-up (b), the decision:** a cancel did NOT deliberately leave undo links usable (the ADR was silent), but it should:
  the cancel link is sent to the CURRENT address, which after a completed change is the NEW one. If cancel deleted the undo
  rows, whoever holds the new address could start a second change and press that cancel link to destroy the owner's only way
  back. So the behaviour stays; it is written into ADR 0027 and pinned by a database test.
- Tests: 20 unit (831 total), 18 database (451), 35 e2e (929): addresses.spec.ts 10, the sticky test 1, the a11y and
  responsive matrices for the new page 24.
- Docs: ADR 0029, ADR 0027 "Decided (2026-11-17)", `docs/AUTH_MANUAL_TESTS.md` section 19, HANDOFF (status, section 11h, issues
  119 to 125, question 24, the two test lessons in section 9), `docs/I18N_REVIEW.md` regenerated.

#### Run it

```
npm ci
npx prisma migrate dev
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code   # 0 = no drift
npm run lint && npm run typecheck && npm test && npm run test:db
env -u DATABASE_URL npm run build      # PowerShell: Remove-Item Env:DATABASE_URL; npm run build
npm run build && E2E_PROD=1 npm run test:e2e
```

Then section 19 of `docs/AUTH_MANUAL_TESTS.md`.

### Account area UX rework, plus the sign-out test race and a harder cancel

No new dependencies and **no schema change, no migration**: `package.json` and the lockfile are unchanged (better-auth 1.7.17,
next and eslint-config-next 16.4.5). No drift check is needed this time.

- **Sign-out race in the e2e specs (issue 114).** Cause: a click on Sign out followed at once by `page.goto`
  cancels the in-flight Server Action. New helper `signOut(page)` (tests/e2e/helpers.ts) waits for hydration, clicks, waits for the
  home URL and for the session cookie to be gone. All 8 call sites in `auth.spec.ts` and the one in `global-setup.ts` use it.
  Every spec was scanned for a click followed within two lines by `page.goto`: no other case.
- **Cancel disables the password** (ADR 0027 updated): the stored hash is replaced by a hash of random bytes, as in
  an undo, in the same transaction that deletes every session and the reset tokens; the reset email follows. Two DB tests (old
  password refused; a new one chosen through the emailed link works) and the e2e cancel test updated, cancel-page advice reworded (EN, AR).
  7 days stays as the named constant `EMAIL_REVERT_DAYS`; the automatic reset email stays.
- **Header account menu** (ADR 0028). Signed in: the person's initial in an orange circle (plus "Hello, <name>" from 1280px), a panel with My
  account, Profile, Security, Sign out. Signed out: a panel with Sign in and Create account. Same disclosure pattern as the mega-menu (button
  with `aria-expanded`, panel of plain links, Escape returns focus, click outside, focus out and navigation close it), click or key only.
  The panel is kept inside the viewport at every width in LTR and RTL. The existing header icons are unchanged.
- **How the header knows who is signed in:** `GET /api/account/state` (first name and initial only; private, no-store; per-IP limit that fails
  open; a request with no session cookie is answered without the database). The pages stay static and cacheable. Until it answers, the header is
  the plain link to /account it was before.
- **Account shell:** a column beside the content from 1024px with Sign out at its foot; a wrapping row of 44px links above the content on
  phones with Sign out last. One `<nav>`, one DOM order.
- **Pages:** Overview is a short summary (hello, "Signed in as <email>" once, device count, links). Profile is one form with one Save (email
  read-only with a link to Security). Security holds Password, Email (with **Change email address**, opening `/account/email`, which is
  highlighted under Security and has a back link), Where you're signed in, Recent security activity.
- Tests: new `tests/e2e/account-menu.spec.ts` (behaviour 7; panel inside the viewport at all 10 viewports x EN/AR x signed in/out = 40; axe with the
  menu open, 2 locales x 2 themes x 2 widths x 2 states = 8; shell at 320 and 1280 in both languages); unit tests for the state domain,
  the cookie check and the store; DB tests for the cancel. `docs/AUTH_MANUAL_TESTS.md` section 18 (and sections 10 and 16 updated).
- Docs: ADR 0028, ADR 0027 "Decided", HANDOFF (status, issues 114 to 118, question 23, section 11g), `docs/I18N_REVIEW.md` regenerated.
- Found by axe while testing and fixed: Sign out sat partly under the sticky header at some scroll positions on the Security page, so from 1024px the side menu now stays below the header while the page scrolls.

### Follow-up: two e2e fixes, the undo for an email change, a harder cancel

No new dependencies; `package.json` and the lockfile are unchanged (better-auth 1.7.17, next and eslint-config-next 16.4.5).

- **E2E fix 1 (issue 107).** Root cause was in the TEST, not the action: `sessions-notice` is an always-present polite
  live region (an empty 1 px sr-only box), which Playwright counts as visible, so `toBeVisible()` passed before the action
  had answered and the single `page.reload()` could render before the event commit. The action already awaits ONE
  transaction (sessions deleted plus the event). The test now waits for the notice TEXT; a structure test forbids the
  `toBeVisible()` pattern on that element. Proof: with a temporary 1.5 s delay in the action the old test fails exactly
  as on the development machine and the new one passes.
- **E2E fix 2 (issue 108).** The warm-up now also signs out, signs in with an unknown address (dummy-hash path) and signs in
  for real, and loads the profile and security pages.
- **Undo an email change** (ADR 0027): 7-day single-use link in the notice to the old address; the old address is reserved;
  restores it, signs out every device, disables the password (reset required), logs it, tells both addresses, emails a reset
  link. Public page `/email-change/revert`. One hand-written migration `20261110000000_email_change_revert`.
- **Cancel is harder:** it signs out every session and emails a reset link.
- Three new emails or variants (EN and AR): `email-changed` (undo link), `email-reverted`, `email-revert-released`.
- Tests: 16 DB (432 total), 6 unit, 2 structure, 1 new e2e plus the cancel e2e extended; the revert page is in the axe and responsive matrices.
- Docs: ADR 0027, AUTH_MANUAL_TESTS section 17 (and section 16 step 2 updated), HANDOFF.

**Run the drift check for the new migration:** `npx prisma migrate dev`, then
`npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code` (expect 0).

### Email change with re-verification, and the M5 follow-ups

M5 was **split**: this milestone is M5; the address book is **M5** (next). Reasons: two independent features, each
with its own migration, drift check, tests and manual steps; a security change and a data feature are easier to review apart.

- **Email change** (`/account/email`, linked from Profile): current password required; a 6-digit code goes to the NEW address;
  the OLD address gets a notice with the masked new address, the device and a **Cancel** link; no way to tell from outside
  whether the new address already has an account (same row, same notice, same answer, same time; the owner of a taken
  address is emailed instead); confirming moves the address, signs out the other devices, deletes pending reset links,
  logs the event and tells the old address. Resend, "use a different address", expiry (30 min), 5 wrong tries.
  Public cancel page `/email-change/cancel` (token in the URL fragment, POST only). Six new rate-limit policies, all fail closed.
  Details and limits: [ADR 0026](docs/adr/0026-email-change-and-reset-notice.md).
- **Reset by email now sends the password-changed notice** too (same template, worded for a reset: every device was signed
  out); logged as before. The reset action takes the page language.
- **Sign-out announcements:** "Signed out of 2 devices." in an always-present polite live region; focus moves to the list.
  `revokeSession` returns `{ count }`. The devices list ("Signed in" with date and time in Cairo time, "Last active" as a date
  only) was already built this way; it is now pinned by a unit test and an e2e assertion.
- **Rules recorded:** no marketing email before M8 and an unsubscribe link on every one (`EMAIL_CATEGORIES` + a test);
  privacy-policy checklist (hashed IP addresses for rate limiting and more); **legal documents versioned and tracked**
  (requirement and proposed placement in docs/HISTORY.md section 15; nothing built).
- **New emails (EN + AR):** `email-change-code`, `email-change-notice`, `email-changed`, `email-change-taken`;
  `password-changed` gained an optional `method`.
- **Migration (hand-written):** `20261105000000_email_change` (3 event types, table `email_change_request`, CHECKs).
  **Run the drift check** (below).
- **Tests:** 23 new unit tests, 24 new DB tests (real PostgreSQL, Better Auth, Argon2), 5 new e2e tests, the new pages
  in the responsive/accessibility matrices (English/Arabic, dark/light, six viewports).
- **Docs:** ADR 0026, AUTH_MANUAL_TESTS sections 14-16, SECURITY.md, HANDOFF (sections 1, 6, 9, 10, 11e, 15, 16; issues 100-106).
- No new dependencies; versions and lockfile unchanged.

Run locally (Git Bash): `npm ci`, `npx prisma migrate dev`,
`npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code` (expect 0),
`npm run lint && npm run typecheck && npm test && npm run test:db`, `npm run build && E2E_PROD=1 npm run test:e2e`.
Manual steps: docs/AUTH_MANUAL_TESTS.md sections 14-16 (two browsers and two mailboxes).

### Account area, part 1

- **New pages:** `/account` (overview), `/account/profile` (edit name, mobile, date of birth, gender; unsaved-changes warning), `/account/security` (change password, signed-in devices with per-device and "Sign out of other devices", recent security activity). All en/ar, RTL, dark and light.
- **Sessions:** a coarse device label (`chrome/windows`, shown as "Chrome on Windows") is stored per session; the raw User-Agent and IP are never stored (database CHECK). New `security_event` table, pruned after 365 days by the daily job.
- **Change password:** current password required, per-account rate limit, keeps this session, signs out the others, writes the event and sends a notice email, all in one transaction. New `password-changed` email template (en/ar).
- **Forms:** phone typing limit 17 and the message "Enter an Egyptian mobile number like 01012345678"; the password hint says "You can use any language" (ADR 0024 items 16-17). Shared phone and gender fields.
- **Migration (hand-written):** `20261104000000_account_security`. **Run the drift check** (see below).
- **Docs:** ADR 0025, ADR 0024 items 16-17, AUTH_MANUAL_TESTS sections 10-13, SECURITY.md, HANDOFF (sections 1, 6, 10, 11d, 16, issues 93-99).
- No new dependencies; versions and lockfile unchanged.

Run locally (Git Bash): `npm ci`, `npx prisma migrate dev`,
`npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code` (expect 0),
`npm run lint && npm run typecheck && npm test && npm run test:db`, `npm run build && E2E_PROD=1 npm run test:e2e`.
Manual steps: docs/AUTH_MANUAL_TESTS.md sections 10-13 (use two browsers).

### Sign-in follow-ups

- Fix: `getSession()` calls `headers()` before reading secrets; per-user pages are `force-dynamic`; build passes with no env; CI verify job restored (no env).
- Verify page: address in a signed HttpOnly cookie (ADR 0024 items 11-12); reworded no-enumeration copy with links.
- UX: code field (numeric, one-time-code, paste cleaning, auto-submit), phone field, global cursor rules, hover/focus audit test.
- E2E: global warm-up and signed-in session for matrices; new auth specs.
- CI: `unit-windows` job. Docs: ADR 0024, AUTH_MANUAL_TESTS, HANDOFF (sections 1, 11c, issues 87-92).

Run locally: `npm ci`, `npm run lint && npm run typecheck && npm test && npm run test:db`, `npm run build && E2E_PROD=1 npm run test:e2e`.
No migration. Windows PowerShell: `$env:E2E_PROD=1; npm run test:e2e`.

## M4 — Search and discovery

- Full-text and typo-tolerant search in English and Arabic with synonyms and suggestions (ADR 0019).
- Comparison of up to four products and a recently viewed shelf (ADR 0020).

## M3 — Browsing

- Category pages with filters from each category's specs (ADR 0016), the home page (ADR 0018), product and bundle pages with gallery, showcase and structured data (ADR 0017).

## M2 — Catalog

- Schema, prices and stock with row locks, bundles whose price and stock are derived from their parts (ADR 0008, 0010, 0014), compatibility rules, and an idempotent seed with drawn placeholders (ADR 0015).

## M1 — Foundations

- Next.js, TypeScript, PostgreSQL, tests and CI; design tokens, light and dark themes, English and Arabic; header, footer, menus and cookie choice (ADR 0001, 0006, 0012).
