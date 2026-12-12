# M7a-2 changelog (card payment screens)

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
