# ADR 0042: Wishlist and back-in-stock alerts (M8a-2b)

Status: Accepted (built in M8a-2b). Builds on the notifications page and consent rules (ADR 0041), the email outbox (ADR 0022),
rate limiting (ADR 0021), the address-book ownership pattern (ADR 0029) and the shared product visibility rule (ADR 0016).

## Context

Shoppers want to keep products to come back to, and to be told when a sold-out product returns. Both are small features with
three real risks: **private data on public pages** (product and listing pages are static and cached for everyone, so "is this
saved?" cannot be rendered into them), **email volume** (an alert is an email a person did not receive a moment ago, so a
busy product could burst), and **correctness of "back in stock"** (stock returns in many ways: a restock, a cancelled order,
an expired reservation, the last missing part of a bundle).

## Decisions

1. **Signed-in only, kept on the account.** No guest wishlist, no device list (decided 2026-12-18): a list that follows the
   person across devices is the point, and a guest list would need a merge step like the cart's. A guest who presses a heart
   is sent to sign in and brought back to the same page.
2. **Hearts are marked after load from one tiny endpoint.** `GET /api/account/saved` returns product ids only (at most 200 and
   50), `Cache-Control: private, no-store`, `Vary: Cookie`. A visitor with no session cookie gets an empty answer without the
   limiter or the database. The static pages stay static; TanStack Query shares one request among all hearts on a page and
   the cache is dropped when the account state says signed out. Clicks first read the server's list, so a click made before
   the list loaded cannot undo a save the page did not know about.
3. **Idempotent toggles with an explicit direction.** The Server Actions take `{ productId, on }`, not "toggle", so a double
   click, a retry or two tabs cannot flip the result. Saving what is saved, or removing what is gone, succeeds with
   `changed: false`.
4. **Limits: 200 saved products, 50 waiting alerts per person.** Enforced under the owner's row lock (`SELECT ... FOR UPDATE`
   on the user, the address book's pattern), so six concurrent requests at a limit of three leave exactly three (tested). An
   already-saved product is accepted even when the list is full. Only products a shopper may see (the shared visibility rule)
   can be saved; a product that was archived since stays in the list as "No longer available" and can always be removed, so
   it never uses a slot unseen.
5. **The wishlist lives in the account area** at `/account/wishlist` (a section in `account-sections.ts`, so the side menu and
   the header menu list it). `/wishlist`, which the header heart links to, redirects a signed-in person there; a visitor gets a plain 200 page with a sign-in
   button (every header link must resolve with 200) that leads to sign-in and then to the list. Numbered pages of 24 (`?page=N`, out-of-range clamps to the last page), the same product card as a listing with
   live price and stock, and a Remove button instead of the heart. The page is noindex like every account page.
6. **A back-in-stock alert is one email, once, and it is not marketing.** It can only be asked for a product that is visible
   and sold out right now (`available = 0` in `product_availability`; a product that is in stock needs none, and an untracked
   product has no stock to wait for). One row per person and product (`unique(userId, productId)`); `notifiedAt` empty means
   waiting. Asking again after it was sent reopens the same row. The email category is `transactional`: the person asked for
   exactly this message, so it needs no consent setting and no unsubscribe link, and the email says it is the only one and
   that the alert is finished. It promises nothing about how long stock lasts and carries no price or urgency wording.
7. **A job, not an event hook, finds returned stock.** `send-stock-alerts` runs every tick. For each product that has a waiting
   alert and is visible and available (`available > 0`), inside one transaction per product it (a) locks the waiting alerts
   with `FOR UPDATE SKIP LOCKED`, (b) takes the product's daily slot, (c) queues one `back-in-stock` email per alert through the
   outbox and (d) sets `notifiedAt`. Because the email row and the finished alert commit together, an alert is emailed if and
   only if it was recorded as sent, never twice, and a failure rolls everything back (tested). Reading availability from the
   view means every way stock can return is covered, bundles included (a bundle is back when its last missing part is).
8. **At most one batch a day per product.** `stock_alert_dispatch(productId, lastSentAt)` is claimed with one atomic
   `INSERT ... ON CONFLICT DO UPDATE ... WHERE lastSentAt <= now - 24h`. A product that sells out and returns several times
   in a day therefore causes one batch; anyone who asked after that batch waits for the first run after the window (tested at
   the exact boundary). The slot is taken only when there is something to send, so an empty run never burns it. One batch is
   capped at 200 alerts; the rest wait for the next window.
9. **Who gets it and when it is dropped.** Only verified accounts, to the account's CURRENT address, in the language of the
   page the alert was asked from (`locale`, CHECKed to the shop's languages). The email expires after 24 hours in the outbox
   (a late "back in stock" is worse than none); if it expires unsent the alert is still finished (documented, accepted).
   Hidden products are never alerted. Finished alerts are listed on the notifications page for 30 days and then deleted by
   the daily `prune-stock-alerts` job, together with dispatch marks older than 30 days.
10. **Rate limits.** Per account: wishlist writes 240 an hour, alert writes 60 an hour; the saved-state read 120 a minute per IP.
    All fail open like every non-auth policy; the row caps and unique indexes bound what a script could do meanwhile. The
    Server Actions also sit behind the per-IP `authSession` policy like the other account actions.
11. **Privacy.** Both tables are personal data tied to the account: cascade-deleted with it, scoped by the session's user id in
    every query (a product id alone reaches nothing of another person), never logged (the job logs counts only, never an
    address or a name), and listed in the privacy checklist. The data export (M8b) must include them.
12. **Accessibility.** The card heart is a 44px toggle button with a constant name ("Save <product> to your wishlist") and
    `aria-pressed`, filled when saved so state never depends on colour; the product-page button's visible words change. Every
    outcome is announced in a polite live region; on the wishlist page the region lives outside the list and focus moves to the
    summary line after a removal, so a keyboard user is not left on a vanished button.

## Not built (and why)

- An alert for an in-stock product, or "tell me when the price drops": a different feature with different consent questions.
- Sharing a wishlist, folders, notes: not asked for.
- Adding a wishlist product to the cart from the wishlist page: the card links to the product page, where quantity and stock
  rules live; revisit with the cart work in M11 if it is missed.
- A back-in-stock email for people without an account: accounts are required to check out, and an address-only alert would
  need its own confirmation and unsubscribe flow.

## Consequences

- Product and listing pages stay static; they gain one small client request for signed-in visitors only.
- Two new job names in the registry (`send-stock-alerts` every tick, `prune-stock-alerts` daily).
- Brevo's free tier allows about 300 emails a day (launch blocker 13): a popular product's batch (up to 200) uses most of
  that; plan accordingly before launch.
- The migration is hand-written (see HANDOFF); run the drift check locally.
