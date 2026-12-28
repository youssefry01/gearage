# ADR 0049: Security policy, error reporting and statistics

Status: accepted (2026-12-28).

## Decision

1. **Two Content Security Policies.** A page rendered for one person (`/account`, `/checkout`, `/admin`) trusts only scripts that carry the value generated for that answer. Public pages are cached as files, and a cached file cannot carry such a value, so they allow the framework's own inline scripts, but never a script from another site. Making every page dynamic would have closed that gap at the price of the cache.
2. **The theme script** is a constant, so its hash is allowed and no page needs a special case.
3. **Uploads and data can never act as a page**: `/uploads` and `/api` answer with a policy that blocks everything.
4. **Errors can go to Sentry** through its plain HTTP endpoint. There is no SDK, nothing runs in the browser, at most 20 reports a minute are sent, and email addresses and long numbers are removed first.
5. **Statistics** use Vercel's cookie-free analytics, off by default, and load only after the visitor agreed.
6. **The product feed** answers only when the catalog is no longer sample data: made-up prices must never be published as offers.

## Consequences

- A new outside origin needs a change in `src/lib/csp.ts`; a browser test fails on any violation.
- Errors that happen only in a visitor's browser are not reported.
