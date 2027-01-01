# Security

Report vulnerabilities privately to the repository owner; do not open public issues for security problems.

**Foundations**

- The environment is validated at startup; secrets come only from environment variables and are never committed (`.env*` is ignored except `.env.example`).
- Scheduled endpoints compare their secret in constant time and answer 401 otherwise. Unknown errors answer a generic message and are logged on the server.
- `npm audit` (high and above) blocks CI; see [ADR 0011](adr/0011-dependency-pins-and-overrides.md).
- `prisma/guard.ts`: destructive Prisma commands and the seed refuse a database that is not local. Production only runs `migrate deploy`.
- Settings that become links accept `https` only, so `javascript:` and `data:` never reach an `href`.
- `/api/status` shows three coarse states and a fixed list of services: no versions, hosts, timings or errors.
- Cookie consent is recorded on this site with its version and time; storage that is not needed stays off until the visitor agrees.

**Database**

- Checks, triggers and append-only histories mean that no code, and no SQL typed by hand, can create negative stock, nested bundles, or edit a placed order, an issued invoice or the stock history.
- `npm run test:db` can only touch a local database whose name ends in `_test` and that is not the development database.
- Uploads are judged by their content, never by the type they claim; SVG is refused; keys cannot leave the storage folder.

**Sign-in infrastructure**

- **Passwords:** Argon2id (64 MiB, t=3, p=1) with a per-hash random salt and a versioned server-side pepper, NFKC-normalized, 12 to 128 characters, no composition rules, rejected if in the Pwned Passwords corpus (k-anonymity, fails open). **Losing or changing `PASSWORD_PEPPER` invalidates every stored password**; rotation procedure in [ADR 0003](adr/0003-password-hashing.md).
- **Rate limiting:** Upstash with a Postgres fallback, per-endpoint fail-open/fail-closed, keys are keyed hashes (no raw IP or email stored). Client IP only from a trusted proxy. See [ADR 0021](adr/0021-rate-limiting.md).
- **Email:** an outbox so a request never waits on, or reveals, whether an address exists; secrets in queued messages are cleared as soon as they are sent or expire; tests can never send real email. See [ADR 0022](adr/0022-email-and-outbox.md).
- **Counting views and visits:** no cookie and no identifier stored. See [ADR 0023](adr/0023-view-tracking.md) and [ADR 0057](adr/0057-counting-visits.md).
- **Server Actions** are defined only through `publicAction`, `authedAction` and `staffAction` (rate limit first, then input validation; unexpected errors reach the client as a generic message). SDKs for Argon2, Upstash and next-safe-action can each be imported in one place only (ESLint).
- **No account enumeration** is a design rule (same message and comparable timing for login, register, forgot password and resend code); the building blocks (`verifyAgainstDummy`, `withMinimumDuration`, the outbox) are tested here.

**Sign-in** ([ADR 0024](adr/0024-auth-flows-and-lockout.md)):

- Better Auth's HTTP handler is **not mounted**; all flows are rate-limited Server Actions. Sessions are HttpOnly, SameSite=Lax, Secure over https, host-only, 7 days, checked in the database on every request.
- No account enumeration in register, login, verify, resend or forgot password (same text, a 1.2 s floor, per-email limits keyed by the typed address). Progressive lockout is keyed by a hash of the address, so unknown addresses lock too.
- Reset tokens live in the URL fragment and are consumed by a POST; a reset revokes all sessions.
- Daily job deletes unverified accounts after 7 days and expired codes, tokens, sessions and lockout rows.

**Account area** ([ADR 0025](adr/0025-account-security-sessions-and-activity.md)):

- Sessions record only a coarse device label (`chrome/windows`); the raw User-Agent and any IP are never stored, and the database refuses anything but that shape. A security activity log keeps event type and time (and the label on sign-ins) for about 12 months.
- Changing a password needs the current one, is limited per account, keeps this session, signs out the rest in the same transaction and emails a notice. The sessions list can sign out one other device or all others; it only ever acts on the signed-in account's own sessions.

## Auth threat-model checklist

Re-check this list whenever auth code changes. "Test" names the automated proof.

| Threat                                  | Control                                                                                                                                                                             | Test                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Password guessing (online)              | Per-IP and per-email limits (fail closed), progressive lockout, Argon2id 64 MiB                                                                                                     | auth.db "locks progressively", e2e lockout (real+unknown)   |
| Credential stuffing                     | Same limits; breached-password check at registration/reset                                                                                                                          | password-policy tests                                       |
| Account enumeration                     | Identical responses and 1.2 s floor; unknown address costs a dummy hash; lockout keyed by hash                                                                                      | auth.db "same answer", e2e "same message"                   |
| Verification-code brute force           | 6 digits, 5 guesses per code, per-email and per-IP limits, 10 min expiry, hashed at rest                                                                                            | auth.db "too many wrong guesses"                            |
| Reset token theft or reuse              | 60 min, single use, in fragment (no log/Referer), consumed on POST, sessions revoked                                                                                                | auth.db reset suite, e2e "single-use"                       |
| Session theft by script (XSS)           | HttpOnly cookie, nothing readable from JS                                                                                                                                           | e2e cookie flags                                            |
| Session on plain http / sibling sites   | Secure + `__Secure-` prefix over https, host-only (no Domain)                                                                                                                       | auth-cookies.db (https)                                     |
| CSRF                                    | Server Action Origin check, SameSite=Lax, no mounted handler                                                                                                                        | e2e foreign-origin replay; structure test                   |
| Open redirect after login               | `safeNextPath` allows same-site paths only                                                                                                                                          | domain unit tests, e2e                                      |
| Stolen database                         | Argon2id + pepper (env only), codes hashed, no raw IP/email in limiter keys, no IP on sessions                                                                                      | auth.db hash format                                         |
| Weak hash left behind                   | Rehash on login when pepper version or parameters changed                                                                                                                           | auth.db rehash                                              |
| Logging secrets                         | No password, code, token or email in logs; codes cleared from the outbox after sending                                                                                              | review + email.service tests                                |
| Pre-registration squatting              | Residual (see ADR 0024); 7-day purge, reset replaces password                                                                                                                       | auth.db purge, reset verifies address                       |
| Stolen session guessing the password    | Change-password limited to 6 per 15 min per account (every attempt counts), 20 per IP; fail closed                                                                                  | account.db "limited per account"                            |
| Session id of another account (IDOR)    | Revocation is scoped by user id; same answer whether or not the id exists; token never selected                                                                                     | account.db "no IDOR"; structure test (no token select)      |
| Concurrent password change/reset        | Compare-and-set on the verified hash inside one transaction; everything rolls back                                                                                                  | account.db "compare-and-set"                                |
| Unnoticed account takeover              | Notice email on change, activity log, devices list with one-click sign-out of others                                                                                                | account.db, e2e "changing the password"                     |
| Over-collection of device data          | Label only (`browser/os`), CHECK constraint, no IP, no raw User-Agent, 12-month retention                                                                                           | account.db "database refuses a raw User-Agent"              |
| Account takeover by changing the email  | Current password required (6 per 15 min per account, every attempt counts); code to the NEW address; notice and cancel link to the OLD one; other sessions and reset tokens revoked | email-change.db, e2e "email change"                         |
| Enumeration through email change        | Same row, same notice, same answer and 1.2 s floor for a taken address; the owner is emailed, not the asker; per-target limit                                                       | email-change.db "TAKEN address looks the same"              |
| Email-change code brute force           | 6 digits, 5 wrong tries (atomic counter), 30 min, HMAC at rest, bound to account and address                                                                                        | email-change.db "wrong codes are counted"                   |
| Cancel link scanned or leaked           | Token in the URL fragment, HMAC at rest, cancels only on a POST from the button, per-IP limit                                                                                       | email-change.db cancel suite, e2e "cancel link"             |
| Old reset link used after email change  | Reset tokens of the account are deleted in the same transaction                                                                                                                     | email-change.db "kills old reset links"                     |
| Double submit / address taken meanwhile | The request is consumed first (one wins); the unique index refuses a taken address                                                                                                  | email-change.db "simultaneous", "someone takes the address" |
| Forgotten authorization on mutations    | `authedAction` checks the session first; every action declares a policy                                                                                                             | structure test                                              |

An email change can be undone from the old mailbox for 7 days (ADR 0027); after that it takes a message to support.

## Card payments (ADR 0036)

- No card data is ever seen, stored or logged: the shopper pays on the gateway's page. Gateway secrets (`PAYMOB_SECRET_KEY`, `PAYMOB_HMAC_SECRET`) are server-only environment variables.
- The only way an order becomes paid is a gateway callback whose signature verified (Paymob: HMAC-SHA512 over twenty ordered fields, constant-time compare; checked before the body is read) AND whose amount and currency equal the stored attempt. The browser's return is never trusted.
- Callbacks are idempotent (unique per provider and event id, checked under the order's row lock) and every outcome is recorded in the append-only `payment_event` table; payments cannot be deleted and a succeeded payment cannot change state (database triggers).
- The callback route reveals nothing: 401 with an empty body for a bad signature, 404 for an unconfigured gateway, 200 for everything verified.
- The mock gateway is selected by test mode and refused in production by the environment checks.

## Wishlist and back-in-stock alerts (ADR 0042)

- Every wishlist and alert query is scoped by the signed-in session's user id; the Server Actions take a product id and an
  on/off choice and never an owner. A product id alone reaches nothing of another account (DB-tested).
- `GET /api/account/saved` answers with the caller's own product ids only, `Cache-Control: private, no-store`, `Vary: Cookie`;
  a visitor without a session cookie costs no limiter hit and no query.
- An alert can only ever email the account's own, verified address: the job reads the address from the account at send time,
  there is no field to put another address in, so the feature cannot be used to send mail to a stranger.
- Abuse bounds: 200 saved products and 50 waiting alerts per account (enforced under the owner's row lock, tested under
  concurrency), per-account write budgets, one alert per account and product, and at most one batch of 200 alerts a day per
  product. A product the shopper cannot see can neither be saved nor alerted.
- Alert emails are queued in the same transaction that finishes the alert (never twice, never lost half-way) and carry no
  token or link that grants access: the links are the public product page and the sign-in-protected notifications page.

## Returns and refunds (ADR 0044)

- Every shopper operation is scoped to the session's account; another person's order or return is NOT_FOUND.
- Amounts are never taken from the client. Quantities are checked under the order's row lock.
- Staff can also work from the command line. Anyone holding `DATABASE_URL` can run them, so treat it as an admin credential; the
  activity log does not cover it. The back office is the normal way and is logged per person (ADR 0046).
- A gateway message can only record a refund for a payment that was received, never above what is paid and owed, once, and it never sends money (ADR 0051).
- Refund references refuse long digit runs, so account and card numbers are not stored.

## Pages that update by themselves (ADR 0067)

- An open page asks only whether something changed. The answer for one order goes to its owner; anybody else gets the same 404 as for an order that does not exist. The answer about all orders needs a staff session with the second step.
- Both are limited per connection and never cached. They carry times and states, no names or amounts.

## Invoices and credit notes (ADR 0045)

- Owner only; another account's order answers 404, as an unknown one does. Pages are per request and noindex.
- Issued rows cannot be changed or deleted (database trigger). Seller details are validated and set by staff only.
- Documents keep the name and delivery address from the order after account deletion, like the order itself.

## Back office (ADR 0046)

| Threat                                                            | Defence                                                                                                                            | Proof                                             |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| A stolen staff password                                           | A code app is required, again every 12 hours; codes work once; wrong codes are rate limited                                        | `staff.db.test.ts`                                |
| An open staff browser used to take the account over               | New recovery codes and a new phone need a fresh code or a recovery code; no codes by email, where the password is reset (ADR 0068) | `staff.db.test.ts`                                |
| An administrator turning on the owner                             | The owner's role and code app cannot be changed by others, in the service and in the database; handing over needs a fresh code     | `staff.db.test.ts`                                |
| A stolen administrator account letting in more administrators     | Only the owner makes, changes or removes administrators, checked in the same transaction                                           | `staff.db.test.ts`                                |
| A customer or a lower role opens an admin page or calls an action | Every page and action checks the capability itself; the answer is a 404                                                            | `return-staff.structure.test.ts`, `admin.spec.ts` |
| Someone denies or hides a change                                  | Append-only log in the same transaction, enforced by a trigger                                                                     | `staff.db.test.ts`                                |
| A former employee keeps access                                    | Changing or removing a role deletes every session at once                                                                          | `staff.db.test.ts`                                |
| A harmful file is uploaded as a picture                           | Type read from the bytes, re-encoded, SVG refused, served with a policy that runs nothing                                          | `storage.test.ts`, `admin-catalog.db.test.ts`     |
| A spreadsheet formula hides in an export                          | Cells that start like a formula are quoted                                                                                         | `csv.test.ts`                                     |

## Pages and headers (ADR 0049)

- Personal pages run only scripts with a one-time value; public pages none from another site. `security-headers.spec.ts` also fails on any violation in the browser.
- No page can be framed, forms can only be sent to the store itself, and plugins are off.
- **Accepted limit:** cached public pages allow inline scripts, so a script injected into one would run. Nothing a visitor writes is rendered as HTML there: reviews are text, and structured data is escaped.

## Public forms (ADR 0047)

- **Groups of robots** ([ADR 0063](adr/0063-protection-against-robots.md)): sign-ups and the emails strangers cause are limited for the whole store, unpaid orders of new customers per person, phone, amount and hour. `tests/db/bot-attack.db.test.ts` runs the attack. The host's firewall handles floods of page views. With its free keys set, Cloudflare Turnstile also checks the sign-up form.
- Contact and newsletter are limited per address and per connection, contain a trap field for robots, and answer the same whether an address is known or not.
- The newsletter link's code sits in the part of the address that browsers never send, is stored only as a hash, and is used on a press, not on opening.
