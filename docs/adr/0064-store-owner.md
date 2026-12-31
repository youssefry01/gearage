# ADR 0064: The owner of the store

Status: accepted (2026-12-31). Adds to ADR 0046.

## Context

All administrators were equal. Someone made administrator could demote, remove or lock out the person who runs the store; the only rule was that one administrator remains. What each role may do was written in code and in documents, where nobody running a shop would look.

## Decision

1. **One administrator is the owner.** Nobody else can change their role, remove them or reset their code app. Apart from that the owner is an administrator like any other.
2. The database guards it as well: at most one owner (a partial unique index), and always an administrator (a CHECK), so a mistake in the code cannot take the role away.
3. The first administrator of a store becomes its owner when they set up their code app. An existing store with one administrator got its owner in the migration.
4. **Only the owner makes, changes or removes administrators**, or resets their code app. Administrators give access to staff and take it away. One careless or stolen administrator account can then not let in more administrators or push the others out. Who the owner is gets read in the same transaction as the change.
5. The owner can **hand the store over** to another administrator who has a code app, with a fresh code from their own app: an open browser is not enough. The old owner stays an administrator.
6. An owner cannot delete their account before handing over.
7. For an emergency the command line can name another owner (`staff owner`) or reset a code app when phone and recovery codes are lost (`staff reset`). Whoever runs it holds the database and is trusted with everything anyway.
8. **Staff** in the back office shows a table of what each role can do. It is made from the rules in `src/domain/staff.ts` that every page and action checks, so it cannot say something else.

## Consequences

- A store without an owner (several administrators before this change) names one from the command line; until then its administrators can only manage staff.
