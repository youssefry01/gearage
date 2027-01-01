# ADR 0068: Another way into the back office

Status: accepted (2027-01-01). Extends ADR 0046 and 0064.

## Context

Everyone with a role signs in with a password and a code from an app. Recovery codes existed, but they were shown once and never again, the sign-in page hardly mentioned them, and nobody could move the code app to a new phone alone. An owner who lost the phone needed a terminal and the address of the database.

## Decision

1. **Recovery codes are the second way in.** The sign-in page explains them under "Can't get a code?", together with what to do when none are left.
2. A page for everyone with a role, **Your sign-in**, shows how many codes are left, gives new ones, and moves the code app to a new phone. Whoever signs in with a recovery code lands there.
3. Both ask for **a fresh code or a recovery code**: an open browser is not enough to take over an account.
4. **The old phone works until the new one is confirmed.** The new secret is not stored before that; the page carries it encrypted and bound to the account. Everything changes in one transaction or not at all. New recovery codes come with it, and other browsers need a code again.
5. **No codes by email or SMS.** The same mailbox can reset the password, so a code sent there would leave one lock where there are two. SMS costs money and numbers can be taken over.
6. Using a recovery code, getting new ones and changing the phone are written to the activity log.

## Consequences

- Someone who loses the phone and all recovery codes still needs a colleague or, for the owner, the command line.
- Recovery codes must be kept somewhere else than on the phone. They can be copied or saved as a file.
