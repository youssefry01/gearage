# ADR 0036: Card payments (M7a)

Status: Accepted (M7a-1 built; sandbox run against real Paymob is the first step of M7a-2). Supersedes the "re-verify docs at M7"
note of ADR 0004. Extends ADR 0008 (stock) and ADR 0033 (orders).

## Gateway

**Paymob Accept**, Intention API with Unified Checkout, behind `PaymentProvider` (`src/server/payments/provider.ts`).
Re-checked against Paymob's published developer documentation in December 2026:

- `POST {base}/v1/intention/` with `Authorization: Token <secret key>` creates the payment (`amount` in cents, `currency`
  EGP, `payment_methods` = the card integration id, `items` summing to the amount, `billing_data`, `special_reference`,
  `expiration` in seconds, `notification_url`, `redirection_url`). The answer carries `client_secret` and `intention_order_id`.
- The shopper pays on `{base}/unifiedcheckout/?publicKey=...&clientSecret=...`. No card data touches our servers (PCI scope
  stays at the lowest level, SAQ A).
- The outcome arrives as a **transaction processed** POST to `notification_url`. Its signature is an **HMAC-SHA512 over
  the concatenation of twenty fields** of the transaction object in a fixed order, hex, in the `hmac` query parameter
  (not over the body, not a header). `paymob-hmac.ts` documents the order; the unit test checks it against a digest computed
  independently with Python's hashlib.
- The browser redirect is never used for the outcome (Paymob's own advice).

Kashier and Fawry were compared in ADR 0004 and stay the alternatives: a second adapter is one file.
Our piastres equal Paymob's cents (1 EGP = 100), so no conversion exists anywhere.

## Cost and onboarding (the one unavoidable paid item)

Sandbox is free. Live mode needs merchant onboarding with Paymob and a per-transaction fee. Everything is isolated behind
the interface, and card payment is OFF unless `PAYMENT_PROVIDER` is set, so the store works with Cash on Delivery alone.

## Flow

1. `placeCardOrder`: the same transaction as COD (cart lock, prices, promo, delivery, totals), except the order is
   `paymentStatus = AWAITING` and its units are **held** (`reserveStock`, 30 minutes) instead of taken. The promo use is
   counted now and given back if the order closes unpaid. **No email yet.**
2. `startCardPayment`: owner-only; needs an AWAITING order and a live hold; inserts a `payment` attempt, asks the gateway
   for a session OUTSIDE any transaction, stores the gateway's id, returns the redirect link. A retry creates another attempt.
3. The gateway calls `/api/webhooks/payments/[provider]`. The adapter checks the signature first (401 if wrong), then
   `applyGatewayEvent` decides with the pure `decideCallback` and acts under the order's row lock.
4. Paid: the hold converts into real stock decrements, the order becomes `PAID`, other open attempts expire, and the
   confirmation email ("Paid by card") is queued in the same transaction.

## Rules that make it correct

- **The only way an order becomes paid is a verified callback** whose amount and currency equal what we asked for. A wrong
  amount is recorded (`amount_mismatch`) and logged as an error; the order stays AWAITING.
- **Idempotent**: `payment_event` is unique per (provider, eventId) where eventId is the gateway transaction id plus the
  state it reports. The check happens under the order lock, so ten simultaneous identical callbacks apply once (tested).
- Only a plain successful charge pays: refunds, voids, follow-up transactions, authorisations without capture and pending
  3-D Secure all map to non-paying kinds (tested).
- **Lock order**: order -> inventory (ascending product id) -> reservations -> promo. The shopper's cancel, the expiry
  sweep and the callback all start with the order row, so they cannot interleave: a payment after a cancel is owed back,
  a cancel after a payment is refused (20-pair race tests).
- A declined card keeps the order waiting (the shopper retries inside the same gateway session); only expiry or cancel ends it.
- **Late payment** (ADR 0008 refined): inside the grace period (10 minutes after the 30-minute window) a success whose hold
  lapsed re-acquires stock and is honoured; if stock is gone, or the order was already swept or cancelled, the order is
  cancelled/kept cancelled with `paymentStatus = REFUND_DUE` (staff refund it in M8b/M9; an error is logged). ADR 0008
  said "re-acquire if possible"; we stop doing so once the order is closed, because reviving a cancelled order would break
  the "CANCELLED is final" rule for little gain (the gateway session itself expires with the hold).
- A second successful attempt on a paid order is `double_payment`: the attempt is recorded, the order and stock untouched,
  an error is logged for a human refund.
- The shopper can cancel an unpaid card order (releases the hold, restocks **nothing** because nothing was taken; the order
  becomes `ABANDONED`) but **not a paid one**: money is held and refunds arrive with M8b.
- Expiry sweep (`expire-unpaid-card-orders`, tick cadence): closes AWAITING orders older than window + grace.
- The browser's return page (M7a-2) must re-read the order and never trust the redirect's query.

## Known limits (tracked in HANDOFF)

- The signature field set and order come from Paymob's documentation and two independent guides; **it has not yet been
  run against a real Paymob sandbox payload.** An unsigned-field difference fails closed (callbacks refused, nothing paid).
- `merchant_order_id` (our attempt id) is not part of the signed fields, so matching uses the gateway order id we stored.
- No status inquiry (reconciliation) call yet, and refunds made in the Paymob dashboard are only recorded, not applied (M8b).
- The mock gateway (`PAYMENT_PROVIDER=mock`, always selected in test mode, refused in production) signs its callbacks with
  an HMAC-SHA256 of the body keyed from `AUTH_SECRET`.
