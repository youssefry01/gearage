# M8a-2a changelog (status diagnostics, cancellation email, notification choices)

**One migration** (hand-written, see below). No new dependencies: `package.json` and the lockfile are unchanged. No new
environment variables. M8a-2 was split: this is 2a; the wishlist and back-in-stock alerts are M8a-2b.

- **Status page diagnostics (HANDOFF issue 216).** The "down" in the full run was not reproduced and its cause is NOT found.
  The failing test now names it next time: `status.spec.ts` keeps its assertion but its message lists every row's state and
  the counts behind email and payments (`tests/e2e/status-diagnostics.ts`, counts only, local database only), and the server
  logs one `status_not_operational` line with a reason per row (probe timeout or slow, sent / failed / overdue emails,
  payment attempts without a gateway session, anomalies). Nothing new reaches the public endpoint. No data is cleared and
  nothing is weakened. What was checked and what was not is in HANDOFF section 11t.
- **Cancellation email.** New template `order-cancelled` (English and Arabic), queued in the same transaction that closes the
  order, dispatched after the commit. Sent when the shopper cancels and when the expiry sweep closes an unpaid card order
  (reason `unpaid`). Number, reason and link only. A card order never says "nothing was charged" (a payment may be in
  flight). Not built: the email for a PAID order cancelled for lack of stock (needs refund wording, M8b).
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
  `docs/I18N_REVIEW.md` regenerated (Arabic machine-written).
- **Tests:** unit 1061 (`render-order-cancelled.test.ts` +5), test:db 662 of 662 (`notifications.db.test.ts` 9; cancel email cases in `order.db.test.ts`, an assertion in
  `payment.db.test.ts`), e2e 1372 listed (`notifications.spec.ts` 4, notifications page in the axe and responsive
  matrices 24, the cancel e2e now reads the email).
- **Docs:** ADR 0041, HANDOFF (sections 1, 6, 11t, 16 item 39, issues 215 to 220), `docs/AUTH_MANUAL_TESTS.md` section 31,
  `docs/MANUAL_TEST_BACKLOG.md`.
