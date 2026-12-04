# M6b-2a changelog (checkout, confirmation page and email)

No migration. No new dependencies; `package.json` and the lockfile are unchanged.

- **Checkout page** `/[locale]/checkout`: address pick or add, Cash on Delivery, items priced by the server for the chosen
  address, terms checkbox, order summary (estimate labelling kept), Place order. Guests are sent to sign in and back.
- **`placeOrderAction`** (`authedAction`, `checkout.ip`): strict input, idempotency key once per page load, every refusal
  mapped to one calm message; figures that changed send the shopper back to the cart with the reason.
- **Confirmation page** `/[locale]/checkout/confirmation/[orderId]`: owner-only (404 otherwise), noindex, the order's snapshot.
- **Confirmation email** (`order-placed`, EN and AR): queued in the order's own transaction, sent after the commit.
- **Cart:** the disabled button is a real link (sign-in first for guests); the cart shows why checkout sent you back.
- **Fix to M6b-1:** same-key races now return the existing order instead of `cart_empty`; stock shortages carry
  `issue: "insufficient_stock"`.
- **Audit fixes:** 44px address radios, no paragraphs inside `<dl>`, ellipsis on loading text, tabular figures.
- Tests: 21 unit, 5 DB (565 total), 31 e2e including matrix entries (about 1075 total); global setup saves one address for
  the matrix account.
- Docs: ADR 0034, HANDOFF section 11m, AUTH_MANUAL_TESTS section 24, MANUAL_TEST_BACKLOG, I18N_REVIEW regenerated.
