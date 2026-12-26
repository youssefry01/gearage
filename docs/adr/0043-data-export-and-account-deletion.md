# ADR 0043: Data export and account deletion (M8b-1)

Status: accepted (owner approved the M8b defaults, 2026-12-24). No migration, no new dependency.

## Context

Law 151/2020 gives people access to and erasure of their data. Orders must be kept for accounting.

## Decisions

- `/account/data` holds both. Each asks for the password again; 6 attempts per 15 minutes per account, 20 per IP.
- Export: a JSON file built on request, 3 a day, read in one repeatable-read transaction. Columns are listed one by one:
  no password hash, session token, code hash, idempotency key or product cost. Money is in piastres.
- Deletion is immediate, followed by an `account-deleted` email. Rows of the account cascade; orders and promo uses are
  unlinked (`SET NULL`) and orders keep the delivery name, phone and address. Outbox rows and verification codes for the
  address are removed by hand because they have no foreign key.
- Blocked while: an order is PENDING to SHIPPED; a refund is owed (REFUND_DUE, two successful payments, or a returned
  card order still PAID); or an email change can still be undone (added during the build: otherwise a hijacker could
  delete the account and the owner's way back with it).
- The user row is locked first, so an order placed at the same moment either blocks the deletion or fails.
- `USER_LINKED_TABLES` lists every user-linked table; a database test compares it with the real foreign keys.

## Consequences

- A double-charged order blocks deletion until M8b-2 can record the refund.
- After deletion a delivered order can only be returned through support.
- Retention of kept orders is not limited yet (needs an accountant and a lawyer). The order snapshot trigger forbids
  editing them, so later anonymising needs a migration.
- M8b-2 must add returns to the export, the registry and the blockers.
