# ADR 0046: Back office and staff access

Status: accepted (2026-12-28). Extended by [ADR 0064](0064-store-owner.md): one administrator is the owner, and only the owner manages administrators; and by [ADR 0068](0068-another-way-into-the-back-office.md): recovery codes and a new phone.

## Context

Until now staff worked from a terminal (`npm run ops`), which needs the database password and leaves no trace of who did what.

## Decision

1. **One application.** The back office is a route group (`src/app/[locale]/(admin)`) with its own frame and its own translations, so a shopper never downloads either.
2. **Two roles, checked by capability.** `STAFF` runs the day (orders, returns, stock, products, customers, reviews, messages). `ADMIN` also handles money going out, rules and people. Code asks "may this role do X" (`domain/staff.ts`), never "is this an admin".
3. **A second step for everyone with a role.** A code app (RFC 6238, own implementation, no dependency), confirmed again every 12 hours. The secret is encrypted with a key derived from `AUTH_SECRET`; a code works once; eight recovery codes are stored only as hashes.
4. **Invisible to others.** A visitor is sent to sign in. A signed-in customer, or a role without the capability, gets the ordinary 404.
5. **Every page and every action checks for itself.** `requireStaff` and `staffAction`; a structure test reads the source and fails if one forgets.
6. **An append-only activity log.** Written in the same transaction as the change, with the actor's name copied so it outlives the account. A trigger refuses updates and deletes.
7. **The first administrator** is made from the command line. After that, roles are given in the back office. Changing a role signs the person out everywhere, and the last administrator cannot be removed.

## Consequences

- The command line keeps working for emergencies and stays outside the log: whoever holds the database address is already trusted with everything.
- Losing `AUTH_SECRET` means setting the code apps up again.
