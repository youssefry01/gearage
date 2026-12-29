# HANDOFF

> Where the project stands and how to work on it. Keep it short and current: details belong in [ADRs](docs/adr), what changed in [CHANGELOG.md](CHANGELOG.md), and the long record in [docs/HISTORY.md](docs/HISTORY.md).

## 1. Status

- **Everything planned is built** (M1 to M14): the store, accounts, checkout with Cash on Delivery and cards, orders, returns, invoices, the back office, legal texts, the PC Builder and the hardening.
- **Not done, because it needs a person, an account or a device:** see the launch checklist in section 6.
- The catalog is sample data; its pictures are drawn placeholders, and on the hosted demo official ones for 37 products (docs/ASSETS.md). The store says so on every catalog page until `CATALOG_DEMO_NOTICE=false`.

## 2. Milestones

One number per milestone. Older notes sometimes split them further; those parts are folded into the number.

| Milestone | What it delivered                                                                                                                 |
| --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| M1        | Foundations: tooling, CI, design tokens, light and dark themes, English and Arabic (right to left), header, footer, cookie choice |
| M2        | Catalog schema, stock with row locks, bundles without a stock number of their own, compatibility rules, seed data                 |
| M3        | Listings with filters, home page, product and bundle pages                                                                        |
| M4        | Search in both languages with typo tolerance, compare, recently viewed                                                            |
| M5        | Accounts: verification, sign-in with lockout, reset, email change with undo, devices, address book                                |
| M6        | Shipping zones, cart, promo codes, Cash on Delivery checkout, order history                                                       |
| M7        | Card payments (Paymob) with signed webhooks, status page                                                                          |
| M8        | Reviews, wishlist, stock alerts, notifications, data export and deletion, returns, refunds, invoices                              |
| M9        | Back office: roles, two-step sign-in, audit log, orders, returns, refunds, stock, overview                                        |
| M10       | Back office catalog: products, bundles, pictures, categories, brands, tags, CSV; the PC Builder                                   |
| M11       | Back office for promo codes, shipping, customers, reviews, messages, content and settings; versioned legal texts                  |
| M12       | Trust pages: legal texts, contact, questions, branches with a map, about, newsletter; serial numbers and warranty dates           |
| M13       | Hardening: security policy and headers, error reporting, hosted image storage, product feed, installable app, documentation       |
| M14       | New look: neutral colors, a normal scale, home slider, cart preview, brand marks, one style for buttons, menus and empty pages    |

## 3. Decisions

| Area               | Decision                                                                                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App                | One Next.js (App Router, TS strict) modular monolith. No separate Node framework.                                                                           |
| DB                 | PostgreSQL; Prisma + `@prisma/adapter-pg`; pooled runtime URL, direct URL for migrations; raw SQL for views/FTS/partial indexes.                            |
| Auth               | Better Auth (Auth.js team joined Better Auth Sept 2025; Auth.js is security-patch-only). Wrapped behind our own `getSession()`.                             |
| Hashing            | Argon2id via `@node-rs/argon2`, target m=64 MiB, t=3, p=1, pepper as Argon2 secret; benchmark to ~150-300 ms; rehash on login.                              |
| Payments           | Paymob behind `PaymentProvider`; re-verify docs at M7. Live mode needs merchant onboarding + fees (only unavoidable paid item).                             |
| Search             | One weighted `tsvector` document per product (both languages), trigram typo tolerance on an ASCII key, synonyms as data; maintained by triggers (ADR 0019). |
| Specs              | JSONB + typed `SpecDefinition` per category (Zod generated from definitions).                                                                               |
| Email              | Brevo + React Email, via `EmailOutbox` with retries.                                                                                                        |
| Rate limit         | Upstash free tier, Postgres fallback behind one interface.                                                                                                  |
| Slugs              | One Latin slug for both locales. Prices use Western digits (`ar-EG` + `latn`).                                                                              |
| Buttons            | Pills in black and white, one solid per view. Orange only for the logo, the cart count, discounts and the running slide (ADR 0052).                         |
| **Guest checkout** | **No.** Checkout requires a verified-email account. Guest _cart_ is allowed and merges on login.                                                            |
| **Locale**         | **Accept-Language detection, fallback `en`, choice remembered in a cookie.** See ADR 0006.                                                                  |
| **Stock model**    | **COD decrements at order creation; online payment reserves with expiry then converts.** See ADR 0008.                                                      |
| Hosting            | Vercel Hobby is non-commercial: fine for demo, Pro (or other host) needed for real sales.                                                                   |

## 4. Architecture and layering

```
route/page/action (thin) -> features/* -> server/services -> server/repositories (Prisma/SQL) -> DB
                                     \-> domain/* (pure TS, no I/O)
```

Lint-enforced: `domain/` imports nothing from app layers, `next`, `react`, or Prisma;
`server/` never imports `features/`, `components/` or `app/`; UI code never imports repositories/db.

```
gearage/
  .github/workflows/ (ci.yml, cron-tick.yml)  .husky/  commitlint  docker-compose.yml  vercel.json
  docs/ adr/ ARCHITECTURE.md SEEDING.md ASSETS.md SECURITY.md
  prisma/ schema/*.prisma  migrations/  sql/  seed/ (index.ts, data/*, placeholders/)
  messages/ en.json ar.json     public/brand/
  src/ app/[locale]/...  app/api/(health|webhooks|cron|og)  proxy.ts
       domain/   money pricing bundle promo compatibility order-state stock
       server/   services repositories db auth payments email storage search security jobs
       features/ catalog home product cart checkout account reviews admin/*
       components/ (ui, layout)   lib/ (env, errors, api-response, logger, i18n)
  tests/e2e/
```

## 5. Conventions

Conventional commits. No `any`. Zod at every boundary. Money only via `domain/money`. Authorization check in every mutation.
Errors via `AppError`; API format `{ ok, data | error:{code,message} }`. Detail goes in `docs/adr/`.

- **Per-person data on static pages:** never render "is this mine/saved?" into a cached page. Mark it after load from a private, `no-store` endpoint that returns ids only (`/api/account/saved`), shared by every control through one TanStack Query key; unwrap the `{ ok, data }` envelope.
- **Toggles are idempotent with an explicit direction** (`{ productId, on }`), limits are checked under the owner's row lock (`lockOwner`), and a per-person cap is tested under concurrency.
- **A live region must outlive what it announces:** never put it inside a list or button that the action removes (wishlist page: `WishlistLive`; alerts: inside `AlertsList`).
- **`aria-label` on a button with visible text must contain that text** (WCAG 2.5.3, axe `label-content-name-mismatch`): "Cancel alert: X", not "Cancel the alert for X".
- **Email that is the person's own request and sent once** (alerts) is `transactional`, is queued in the same transaction that marks it done, and expires fast; marketing mail needs consent and a way to stop it.
- **Jobs that look for "something became true" read the database state (view) every tick** instead of hooking every cause (restock, cancel, expiry, bundle parts), and take their per-product "once a day" slot with one atomic upsert.

**E2E lessons:** (1) never assert a pixel size with a raw `getBoundingClientRect().height` (Windows gives 43.99998 for a 44px control): `Math.round` it first, as `responsive.spec.ts` and the address-book tests do; (2) never assert the header Account link without allowing the button: once `/api/account/state` answers, the menu replaces the link with a button, so a test that only passes "by timing" is wrong; accept link-or-button. **Sticky offsets:** anything that sticks under the header uses `var(--header-sticky-h)` (published by `HeaderOffset`), never a fixed `top-*`.
Search (ADR 0019): normalize with `domain/search-normalize` ONLY (its SQL twins in the migration must stay identical; a DB test compares them); new searchable text goes into `search_build_vector` via a migration (the no-drift test enforces it); search is never indexed; model numbers and anything with a digit are never auto-corrected; Arabic synonyms live in `domain/search-synonyms.ts` and need native review. `npm run search:try -- "query"` runs the real pipeline from the terminal.

- **Never hardcode the store name**: use `src/config/brand.ts` (code) or `{brand}`/`{tagline}` (messages). `npm run brand:check` enforces it.
- **Never write hex colors** in components: semantic classes only. Add/change colors in `src/design/tokens.ts`, then `npm run tokens:build`; add a `CONTRAST_PAIRS` entry for every new usage.
- **i18n**: no hardcoded UI strings; every message exists in all locales with identical keys/placeholders (test-enforced). Use logical CSS (`ms-`, `ps-`, `start-`, `text-start`), never `left/right`. No letter-spacing on Arabic (the `tracking-display` token is 0 under `:lang(ar)`).
- **Metadata**: pages return `pageMetadata(locale, ...)` from `src/lib/seo.ts`. Never return a partial `openGraph` (Next replaces nested objects).
- **Responsive**: mobile-first; every page works at 320px; touch targets >= 44px (`min-h-11`); no horizontal page scroll. Add new pages to `PAGES` in `tests/e2e/viewports.ts`.
- **Tailwind class order**: Prettier's Tailwind plugin reorders class strings. When scripting edits, rewrite whole files instead of string-replacing class lists.
- **Never bake a display utility into a shared class string** (`inline-flex`, `flex`, `block`) that callers combine with `hidden`: the display utility wins in the generated CSS. This caused two real bugs (wishlist icon on phones, top-bar item on tablets). Put `inline-flex`/`hidden md:inline-flex` on the element itself.
- **Touch targets**: 44px on everything (`min-h-11 min-w-11`; short text links need `min-w-11` too). The ONE exception is the dense desktop top bar, 32px with a fine pointer, lifted to 44px by `pointer-coarse:`. The e2e matrix runs phones/tablets as real touch contexts (`isMobile + hasTouch`) so `(pointer: coarse)` is what is tested.
- **Theme**: `data-theme` is not a React prop on `<html>` and is not persistent DOM state (a locale switch remounts the layout and rebuilds `<html>`'s attributes). `ThemeScript` (server-rendered only, to avoid React 19's script-tag warning) covers first paint; `ThemeSync` re-applies the stored theme in a layout effect.
- **React lint**: `react-hooks/set-state-in-effect` is on. To reset state when a prop changes (e.g. close a menu on navigation), adjust state during render (`if (path !== last) { setLast(path); setOpen(false) }`), not in an effect.
- **E2E robustness**: a hover/click before hydration is lost. Use `openMegaMenu`/`openDrawer` from `tests/e2e/helpers.ts` (they retry until `aria-expanded`/dialog). Specs import `test`/`expect` from `./fixtures` (pre-sets the consent cookie so the banner does not cover pages; opt out with `test.use({ consent: false })`).
- **Links**: every path lives in `src/config/routes.ts` (store) or `src/config/admin-routes.ts` (staff). A public page also goes into `INDEXABLE_PATHS` (`src/lib/sitemap.ts`).
- **Server Actions**: next-safe-action, confined and swappable per [ADR 0013](docs/adr/0013-server-side-structure.md). Services stay framework-free.
- **Money** is integer piastres, only through `domain/money` (allocation by largest remainder, VAT, formatting). Bundle prices and bundle stock are DERIVED (views `product_pricing`, `product_availability`), never stored; each view has a TypeScript twin and a randomized parity test.
- **Time zones**: all times are UTC. SQL uses `timezone('UTC', now())`, raw SQL passes `"...Z"::timestamp` via `utc()`, services take an explicit `now` and set `createdAt` themselves, no CHECK may depend on a `DEFAULT CURRENT_TIMESTAMP`. The DB suite must pass under Node and DB session zones UTC, Africa/Cairo, America/Los_Angeles and Pacific/Kiritimati.
- **Stock changes**: only through `server/services/inventory.service.ts`. Every operation locks inventory rows in ascending product id (`lockInventory`), re-measures under the lock, writes in one transaction (all-or-nothing) and takes an optional `tx` so order creation and stock can share a transaction.
- **Database invariants** (CHECKs, triggers, views) are part of the design (ADR 0014). New constraints get a test in `tests/db/schema.db.test.ts` that attacks them.
- **Hand-written migrations**: allowed only when the engine is unavailable; follow Prisma naming exactly, say so in the file header and the changelog, and rely on CI's `migrate diff` check.
- **DB tests** live in `tests/db/*.db.test.ts`, run with `npm run test:db` on the separate `gearage_test` database only, and use the helpers in `tests/db/helpers.ts`. Create products concurrently only through `upsert`-based helpers (`makeCategory` is race-safe).
- **Marketing email** needs the person's consent and a way to stop it in every message. The store itself sends only transactional email (`EMAIL_CATEGORIES`, test-enforced); staff export the newsletter list for a sending service.
- **Account emails go to the address on the account at the time.** An email change (ADR 0026) deletes the account's other sessions and its password-reset tokens in the same transaction; anything new that stores a token or a link bound to an address must be invalidated there too.
- **Unlayered CSS beats Tailwind utilities** (utilities live in a layer). Theme-swap rules (logo) are deliberately unlayered.

**Back office** (ADR 0046)

- A new admin page calls `requireStaff(locale, capability, path)` first, and a new admin action is a `staffAction(capability)`. A structure test fails otherwise. Capabilities live in `domain/staff.ts`.
- Every change staff make writes an audit entry in the same transaction (`recordAudit`). Names, never secrets or whole records.
- After a change that shoppers can see, call `refreshCatalog()` so the cached pages are rebuilt.
- Errors carry an `issue` code; its text is `Admin.errors.<issue>` in both languages.

**Legal texts** (ADR 0047)

- A published version is never edited: make a new one. Every new version of the terms or the privacy policy asks customers to agree again.
- When you store a new kind of personal data, add it to the export and the deletion (`USER_LINKED_TABLES`, test-enforced) and to the privacy text.

**Security policy** (ADR 0049)

- A new outside origin (image, script, frame) must be added to `src/lib/csp.ts`, with a reason. Pages with personal data belong under `/account`, `/checkout` or `/admin`, where scripts need a nonce.

## 6. Launch checklist

**Before anyone can order for real**

1. Replace the sample catalog: real products, prices, stock, warranty and delivery fees. 56 seeded specs are flagged for checking ([docs/SEEDING.md](docs/SEEDING.md)). Then set `CATALOG_DEMO_NOTICE=false`, which also turns on the product feed and offer data for search engines.
2. Real product pictures, licensed or used with permission ([docs/ASSETS.md](docs/ASSETS.md)).
3. A lawyer checks every legal text, which language prevails, the minimum age, the VAT treatment and whether an electronic tax invoice (ETA) is required. Then publish the texts in the back office: until then each page says it is a draft.
4. A native speaker reads the Arabic ([docs/I18N_REVIEW.md](docs/I18N_REVIEW.md)).
5. Fill in **Settings** in the back office: contact details and the seller printed on invoices. An invoice issued without them stays without them.
6. Replace the sample branches and promo codes.

**Hosting** (steps in the [README](README.md#deployment))

7. Back up `PASSWORD_PEPPER` in a password manager before the first registration. Losing it invalidates every password.
8. Authenticate your own domain in Brevo (DKIM, DMARC) and send from it. The free plan sends about 300 emails a day; announcements of legal changes are spread over days for that reason.
9. The schedule in `.github/workflows/cron-tick.yml` needs the repository secrets `APP_URL` and `CRON_SECRET`; until they are set its runs do nothing. The store also runs them itself while people use it (ADR 0007).
10. Vercel's free plan is for non-commercial use. Selling needs a paid plan or another host. Supabase's free plan pauses when idle and has no point-in-time backups.

**Card payments**

11. Replace the Paymob test keys with live ones. Test mode works on the hosted demo: a real test payment was signed, accepted and applied on 2026-12-29. So did a declined card, Pay now and a refund ([docs/PAYMOB_SANDBOX.md](docs/PAYMOB_SANDBOX.md)).
12. Then a merchant account, live keys, and the webhook address in their dashboard.

**Needs a person or a device:** [docs/MANUAL_TEST_BACKLOG.md](docs/MANUAL_TEST_BACKLOG.md) (real inbox, phone, printer, screen reader).

## 7. Running the store

- **First administrator:** register, verify the email, then `npm run ops -- staff grant you@example.com admin`. The next sign-in asks to set up a code app. Everyone else gets a role under **Staff**.
- **Lost phone:** a recovery code, another administrator (**Staff**, "Reset code app"), or the command above again.
- **Roles:** staff run orders, returns, stock, products, customers, reviews and messages. Administrators also handle refunds, promo codes, shipping, settings, legal texts, staff and the activity log.
- **Every working day:** Overview shows new orders, returns to decide, refunds owed (send within 7 days), low stock and unread messages.
- `npm run ops` still does the order and return work from a terminal, for an emergency.

## 8. Environments

Dot-folders and dotfiles in the repo: `.github/` (workflows `ci.yml`, `cron-tick.yml`, `dependabot.yml`), `.husky/` (`pre-commit`, `commit-msg`; `_` is generated and ignored);
files `.env.example`, `.gitattributes`, `.gitignore`, `.npmrc`, `.nvmrc`, `.prettierignore`, `.prettierrc.json`. Ignored/local: `.git/`, `.next/`, `.vercel/`, `.env`, `.env.hosting`.

- Local: `.env` (from `.env.example`) with a local Postgres. Avoid a file called `.env.production`: `next build`/`start` load it.
- Production: `npm run hosting` (`init`, `check`, `setup`, `admin`) works from `.env.hosting`, which is also what Vercel imports. Supabase `DATABASE_URL` = transaction pooler (6543), `DIRECT_URL` = session pooler (5432); the `db.*` address needs IPv6. `APP_URL` defaults to the Vercel domain. Only `main` deploys. `ENABLE_STYLEGUIDE` stays `0`.
- Migrations: local `prisma migrate dev`; production **only** `prisma migrate deploy`. `prisma/guard.ts` refuses `migrate dev|reset`, `db push|seed|execute` and `studio` on any non-local host; the one exception is `npm run db:seed:demo`, which fills an empty database whose host you type.
- `.github/workflows/cron-tick.yml` calls `/api/cron/tick` every 10 minutes. It needs the repo secrets `APP_URL` and `CRON_SECRET`; without them a run does nothing.
