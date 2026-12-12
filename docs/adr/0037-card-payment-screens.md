# ADR 0037: Card payment screens (M7a-2)

Status: Accepted (built in M7a-2; the first real Paymob sandbox payment is run by the owner with `docs/PAYMOB_SANDBOX.md`).
Extends ADR 0036.

## What the shopper sees

1. **Checkout** offers Cash on Delivery (chosen first) and, only when `cardPaymentsEnabled()` (a gateway is configured; test
   mode always has the mock), "Pay by card". The card note says the shopper pays on the partner's page, that we never see or
   store the card number, and for how many minutes the items are held (from `PAYMENT_WINDOW_SECONDS`, never typed twice).
2. **Place** with card: the Server Action places the order (AWAITING, stock held), then opens the gateway session and returns
   its address. The browser follows it only after `isSafeGatewayUrl` (HTTPS, or this site for the stand-in page). If the
   session could not be opened the order still exists: the browser goes to the payment-return page, which offers "Pay now".
3. **Gateway page.** Real: Paymob's. Development and tests: our stand-in at `/[locale]/checkout/mock-gateway/[paymentId]`.
4. **Payment-return page** `/[locale]/checkout/payment-return/[orderId]` re-reads the order and ignores every query
   parameter (`success=true` changes nothing). States (`returnState`, pure): `paid` and `not_card` go on to the confirmation
   page; `waiting` (at least two minutes of hold left) polls every 3 s for about two minutes and offers Pay now;
   `window_closed` (under two minutes left, order not yet swept) says so and keeps checking, because a late callback inside
   the grace is still honoured; `closed` (cancelled or swept, never paid); `refund_due` (money arrived after close).
5. **Order pages.** An unpaid card order wears the badge "Waiting for payment" (not "Received") and shows a payment panel
   instead of the fulfilment timeline; Pay now sits under the badge. A paid card order has no cancel button and a "contact us"
   note (refunds are M8b). An unpaid one can be cancelled and the text says nothing was charged.
6. The **confirmation page** of an unpaid card order redirects to the payment-return page; a paid one says "Paid by card".

## The stand-in gateway

Exists only when the configured gateway is the mock (otherwise a 404, tested). Owner-only like every order page. Its buttons call
a Server Action; the service builds a body as a gateway would, signs it with the mock's key, passes it through the mock
adapter's `parseWebhook` (signature first) and then `applyGatewayEvent`, the one place an order becomes paid. It does NOT call
the route over HTTP (so it never depends on `APP_URL` matching the port); the route itself has its own tests. A decline leaves
the order waiting, as a real declined card does.

## Decisions

- The badge, wording and "Pay now" rules live in `src/domain/payment-view.ts` (13 unit tests), not in components.
- "Pay now" needs at least `PAYMENT_MIN_SESSION_SECONDS` (120) left in the hold; the server re-checks (`startCardPayment`).
- No cancellation email and no "contact us" link yet (M8a and M12).
- No Content-Security-Policy exists yet (launch work); when it is added, top-level navigation to the gateway is not blocked by
  it, but any `form-action` directive must be checked against the Paymob host.
- Not covered by e2e: the `window_closed` page (an order's `placedAt` cannot be changed, the database guard forbids it); it is
  covered by the unit tests of `returnState` and by the same page code as the other states.
