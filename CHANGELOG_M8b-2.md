# M8b-2 changelog (returns, refunds, cancelling a paid order)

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

## Verified in the sandbox (Linux, Node 22)

- Gates (typecheck, lint, format, tokens, contrast, brand, i18n review, seed docs); unit 1123; test:db 714.
- `npm audit --omit=dev`: 0 vulnerabilities. Build with no `.env` passes; normal build passes.
- e2e on a production build: 1483 of 1483 in 30 shards with 1 worker. Shards 1 to 8 ran before four small fixes to
  the new screens; card-payment, orders and account were re-run afterwards (85 of 85).
- Seen once: axe found no document title straight after the in-app navigation that follows a return request. The test
  now waits for a title. The cause (title streamed after navigation) is assumed, not proven.
- `status.spec.ts` did not fail.

## Not verified

The migration drift check (no Prisma engine here), Windows, CI (including the new shard matrix and its duration), real
Brevo, real devices, the Arabic wording, and the first real Paymob sandbox payment (still not run).
