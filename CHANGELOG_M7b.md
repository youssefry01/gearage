# M7b changelog (the status page)

No migration. No new dependencies; `package.json` and the lockfile are unchanged. No new environment variables.

- **Page:** `/en/status` and `/ar/status`: overall banner, five services (website, ordering and search, store data, email,
  payments), each with an icon and a word, the check time in Cairo time, a skeleton while loading and a "Try again" state.
  Static shell, `noindex`, breadcrumbs, polls once a minute while the tab is visible.
- **Contract:** `/api/status` now returns five components. Email and payments are derived from the outbox and the payment
  tables, never from a live Brevo or Paymob call (ADR 0038). Cache 60 seconds in memory and at the CDN (was 30).
- **Pure rules:** `emailState`, `paymentsState` and their thresholds in `src/domain/status.ts`.
- **Repository:** `src/server/repositories/status.repository.ts` (three small counts per component, no row content).
- **Tests:** unit 1015 to 1028, test:db 609 to 617 (`tests/db/status.db.test.ts`), e2e 1214 to 1252
  (`status.spec.ts` 14, plus `/status` in the axe matrix 4 and the responsive matrix 20). `waitForPageContent` waits for the board.
- **Docs:** ADR 0038, `docs/AUTH_MANUAL_TESTS.md` section 28, `docs/MANUAL_TEST_BACKLOG.md`, HANDOFF section 11q.
- **Routes:** `status` moves from the "coming soon" list to the real pages.
