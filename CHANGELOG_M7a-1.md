# M7a-1 changelog (card payments core)

One migration (`20261205000000_payments`, hand-written; run `npx prisma migrate dev`, then the drift check). No new
dependencies; `package.json` and the lockfile are unchanged. **M7a was split** (see HANDOFF item 181): this delivery is the
backend; **M7a-2** adds the checkout card option, the in-app mock gateway page, the payment-return page, card wording on
the order pages, and e2e/axe/responsive coverage in both languages.

- **Gateway:** Paymob (Intention API + Unified Checkout) behind `PaymentProvider`; a `mock` gateway for development and
  tests (always selected in test mode, refused in production); `PAYMENT_PROVIDER` off by default (Cash on Delivery only).
- **Webhook:** `POST /api/webhooks/payments/[provider]`: signature first (401), 404 for any gateway that is not configured,
  400/413 for junk, 200 for every verified event, 5xx only when something really failed.
- **State machine:** pure `decideCallback` in `src/domain/payment.ts`. Idempotent per (provider, event id). Amount and
  currency must match. Late, double, after-cancel and unfulfillable payments each have a defined outcome (ADR 0036).
- **Orders:** `placeCardOrder` (stock held 30 min, promo counted, no email), `startCardPayment`, a paid card order cannot be
  cancelled by the shopper (refunds are M8b), cancelling an unpaid one restocks nothing, `expire-unpaid-card-orders` job.
- **Schema:** `PaymentStatus` gains `AWAITING`, `ABANDONED`, `REFUND_DUE`; tables `payment` and `payment_event` with CHECKs and
  guard triggers (amount fixed, succeeded is final, events append-only, nothing deleted).
- **Email:** the order confirmation says "Paid by card" for card orders and is sent when payment is confirmed.
- **Tests:** +38 unit (998), +32 DB (602), +4 e2e (1135 listed; the webhook spec needs no browser).
