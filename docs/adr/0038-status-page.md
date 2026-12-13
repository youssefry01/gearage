# ADR 0038: The public status page (M7b)

Status: Accepted (built in M7b). Extends the footer dot and `/api/status` of M1b and the limiter of ADR 0021.

## Context

The brief asks for a public, localized `/status` page showing the overall state plus website, API, database, email and
payments, a compact dot in the footer, coarse states only, cached and polled gently, rate limited, and no live database
or third-party call on every visit. The dot and a cached endpoint with website, API and database already existed.

## Decisions

1. **Email and payments are derived from our own records, never from a live call.** A visit must not cost a Brevo or
   Paymob request, and a status page that calls the gateway would burn quota and prove little.
   - Email: over the last 60 minutes, the share of messages that failed for good or expired unsent (`FAILED`, `EXPIRED`)
     among sent plus failed, and the age of the oldest message nobody picked up (a `PENDING` one past its next attempt, or
     a `SENDING` one whose lease ran out). Under 3 samples the share says nothing. 30 percent is degraded, 70 percent is
     down; a queue overdue by more than 15 minutes is degraded, by more than 60 is down.
   - Payments: over the same hour, the share of payment attempts that never got a gateway session (`providerRef` empty and
     `EXPIRED`, or still `CREATED` after 2 minutes), with the same thresholds, plus any verified callback whose outcome is
     `amount_mismatch` or `unexpected_order` (degraded, never down by itself). A declined card is the shopper's business
     and never counts. With card payment switched off the row is operational and says nothing about a gateway (Cash on
     Delivery works).
   - With the database down, both rows are down (the outbox and the orders live there). If only the counts fail while the
     probe passed, both are degraded and a `status_signal_failed` line is logged.
2. **The rules are pure** (`src/domain/status.ts`: `emailState`, `paymentsState`, thresholds as exported constants), so they
   are unit tested without a database. The repository (`status.repository.ts`) is three small counts per component and
   reads no row content (no address, no error text).
3. **One cache, one limiter.** The service keeps one in-memory result per instance with single-flight, now 60 seconds (was
   30); the CDN holds it for 60 seconds. `/api/status` keeps its per-IP limit (fail open). The page adds no endpoint.
4. **The page is a static shell with a client board.** `/[locale]/status` renders without touching the database at build or
   render time (the no-env build stays green); the board reads `/api/status` in the browser once on load and then once a
   minute while the tab is visible. A skeleton keeps the board's height; a failed read says "Status unavailable" with a
   "Try again" button. The page is `noindex` (a cached copy in a search result would be wrong the moment it was made).
5. **Coarse by construction.** The client parser drops every field except `overall`, five known component names and the
   check time; a test checks the endpoint exposes nothing else. State is an icon shape plus a word, never colour alone.
6. **The footer dot is unchanged** and now reads the five-component contract.

## Consequences

- A quiet store reads "operational" (too few samples to judge); one failed email in an hour cannot turn the page amber.
- The payments row cannot see a gateway outage until shoppers hit it; accepted over polling the gateway.
- The tick workflow is not part of the page. A stalled retry queue does show up, as an overdue email.
- Uptime history stays out (the brief says current status only for now).
