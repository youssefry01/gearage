# ADR 0034: Checkout, confirmation page and confirmation email (M6b-2a)

Status: accepted (built with the recommended defaults; owner answers pending, HANDOFF section 16 item 32).

## Context

M6b-1 made `placeCodOrder` correct under concurrency but gave it no screen. The checkout page must never let the browser
decide money, must survive double clicks and retries, must refuse (not silently reprice) when the figures changed, and
must send exactly one confirmation email for exactly the orders that exist.

## Decisions

1. **The browser sends almost nothing.** `placeOrderSchema` (strict, in `src/domain/checkout.ts`) allows only: the address
   id, the promo code as stored on the device (and only when the priced view says it is applied), the total the shopper
   saw (`expectedTotal`), an idempotency key, the terms tick and the language. Lines, prices, stock, discount, delivery
   and VAT are read again on the server inside the order transaction. The buyer is the session's user, never a field.
2. **Server Action, not a route handler.** `placeOrderAction` is an `authedAction`: the session is proved before work, the
   per-IP `checkout.ip` budget is enforced by the action client, the per-account `checkout.user` budget inside the
   service. Next's built-in Server Action origin check covers cross-site posts.
3. **One idempotency key per page load**, generated in the client component. A double click, a retry after a timeout or
   two tabs sharing the page state are one order. The service answers any conflict with the key's existing order
   (`created: false`) when one exists, which also fixes a race where the loser of two simultaneous submissions found an
   empty cart (found while building this, covered by a DB test with ten simultaneous submissions).
4. **A changed total refuses; it never reprices.** If the server's total differs from `expectedTotal`, or the cart,
   stock, a code or a product's eligibility changed, nothing is ordered and the shopper goes to the cart with one calm
   reason (a client-side notice store, not persisted) and the new figures. Messages never reveal why a code failed
   (the generic code message of ADR 0032).
5. **Delivery is priced for the chosen address**, not for the cart page's estimate choice: the priced cart request takes the
   address's governorate. The estimate labelling stays until the owner confirms real zones and fees.
6. **The confirmation email is part of the order transaction.** `enqueueEmail` runs with the order's transaction client,
   so the row exists if and only if the order committed, and it is built from the stored figures (no second source of
   truth). Sending is after the commit and best effort (`dispatchAfterResponse`); the outbox job retries. The payload
   schema accepts `COD` only and carries no card data. Titles are rendered in the order's language.
7. **The confirmation page reads the order's snapshot, owner-only.** Another person's id is a 404 that reveals nothing; a
   signed-out visitor is sent to sign in. It is never indexed, sends no referrer, and no order id appears in metadata.
8. **Accessibility patterns:** radios use the same 44px hit-area pattern as `Checkbox`; notes are never children of a
   `<dl>`; the error box takes focus and is a live alert; the primary action is disabled until valid with a visible
   reason (a money action must not be one stray click away).

## Consequences

- Order history, detail, the status timeline and the cancel button (M6b-2b) read the same service functions.
- Real e2e orders consume seeded stock; a restock helper is planned.
- Card payments (M7) will add a second `paymentMethod` and a payment state machine; the email schema's `COD` literal is
  the place to widen then.
