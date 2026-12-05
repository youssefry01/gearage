# ADR 0035: Order history, order page, status timeline and customer cancel (M6b-2b)

Status: accepted (built with the recommended defaults; owner answers pending, HANDOFF section 16 item 33).

## Context

After M6b-2a a shopper can place an order but cannot see it again. The account area needs a list, a page per order and a
way to cancel an order that has not been touched yet, without opening any way to see or change someone else's order and
without the page ever disagreeing with what was bought.

## Decisions

1. **Owner-only by construction.** Both pages read with the signed-in person's id (`getMyOrder`, `listMyOrders`); another
   person's order id, an unknown id and a malformed id are the same 404, and a guest is sent to sign in. The order page's
   metadata is static (no number or id) and both pages are `noindex`, `no-referrer`, dynamic.
2. **The page shows the order's own snapshot, never the live catalog.** Titles, prices, parts, totals, address and ETA
   come from what the order stored, so later catalog or address edits cannot change it. A bundle is one line with its
   parts listed under it (the parts are the order's `order_item_component` rows).
3. **Numbered pages, not cursors.** `?page=N`, ten orders a page, newest first with the id as tie-breaker (a page never
   repeats or skips a row). A page past the end redirects to the last page; non-numeric input is page 1. Offset paging is
   fine at this size (one person's orders) and gives shareable, back-button-friendly URLs. The numbered-link markup is
   shared with the catalog (`PageLinks`).
4. **Timeline from the status history** (`buildTimeline`, pure and tested). An order on its way shows the whole path with
   reached steps timed and the rest "not reached yet"; a delivered order has every step done; a cancelled or returned
   order shows only what it reached and then the exit, so it never promises a delivery. The list is an `<ol>` with each
   step's state in words (colour and icon are decoration) and `aria-current="step"` on the present one; it is vertical at
   every width, so 320px needs no horizontal scroll and RTL needs only logical properties.
5. **Tracking is two nullable columns on the order** (`trackingCarrier`, `trackingNumber`), written by staff in M9 and
   shown when present. They are the order's life, not its snapshot, so migration `20261204000000_order_tracking` lets them
   change in the immutability guard while every other column stays frozen, and adds CHECKs (1 to 64 characters, a carrier
   needs a number). No tracking URL is stored: a link built from free text would be an open-redirect risk, and carriers'
   URL formats differ.
6. **Cancel is the existing, already-tested service call.** `cancelOrderAction` is an `authedAction` (`auth.session` per-IP
   budget) around `cancelOrderByCustomer`, which holds the row lock, allows PENDING only, gives stock and the promo use
   back, records the event, is idempotent, and spends the per-account `order.cancel.user` budget. The button asks first
   ("Keep my order" has focus, so Enter by reflex keeps the order). The client never sends an owner or a status.
7. **A race is a sentence, not an error screen.** If the shop confirmed the order a moment earlier ("not_cancellable"), or
   it was cancelled in another tab, the shopper gets one calm message, the page re-reads and shows the real state, and
   focus moves to the page heading (the pressed button is gone). The live region and message live in a component that
   stays mounted across the refresh, so a screen reader still hears the result.
8. **Orders is a menu section** (`account-sections.ts`, second after Overview) so the account side menu and the header
   account menu both gain it from one list. The confirmation page links to the list ("My orders").
9. **E2E database helpers are plain SQL on the local database only** (`tests/e2e/restock.ts`): they top stock up (with a
   RECEIVED history row), move an order along the way staff will in M9, and copy an order to reach a second page. They
   refuse a non-local database, do nothing without `DATABASE_URL`, and are themselves covered by DB tests so a typo fails
   `npm run test:db` rather than the first e2e run.

## Not in this milestone

A cancellation email (fits M8a notifications), staff changing status or tracking (M9), returns (later), an orders card on
the account overview, and invoice PDF (M9/M10).

## Consequences

Everything the shopper sees about an order is read from the order. Adding staff actions later only has to write status and
tracking; the pages already show them.
