# Gearage

A PC hardware store for the Egyptian market: storefront, checkout and back office in one Next.js application. Bilingual (English and Arabic, right-to-left), priced in EGP, with Cash on Delivery, card and transfer payments, gift cards delivered as codes, a PC Builder that checks whether parts fit, and everything that follows a sale: tracking, returns, refunds, invoices and warranty.

[![CI](https://github.com/youssefry01/gearage/actions/workflows/ci.yml/badge.svg)](https://github.com/youssefry01/gearage/actions/workflows/ci.yml)

**Live demo: [gearage-store.vercel.app](https://gearage-store.vercel.app)**

> **Status:** complete, tested and online as a demo. No real products are sold. The catalog is sample data: 46 products show official pictures from Open Icecat on the demo and the others drawn placeholders, and the legal texts are drafts until a lawyer has read them.

**Contents:** [Screenshots](#screenshots) · [Highlights](#highlights) · [Features](#features) · [Stack](#stack) · [Architecture](#architecture) · [Data model](#data-model) · [Getting started](#getting-started) · [Environment variables](#environment-variables) · [Scripts](#scripts) · [Testing](#testing) · [Migrations](#migrations) · [Security](#security) · [Deployment](#deployment) · [Roadmap](#roadmap) · [Documentation](#documentation)

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/home.webp" alt="The home page in English, in the light theme"><br><sub>Home page</sub></td>
    <td width="50%"><img src="docs/images/product-arabic.webp" alt="A product page in Arabic, laid out from right to left, in the dark theme"><br><sub>Product page in Arabic, right to left</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/pc-builder.webp" alt="The PC Builder warns that the processor and the memory do not fit the chosen motherboard"><br><sub>PC Builder, explaining why parts do not fit</sub></td>
    <td width="50%"><img src="docs/images/back-office.webp" alt="The back office overview: work that is waiting, sales, orders, and a chart of sales per day"><br><sub>Back office overview</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/orders-arabic.webp" alt="The list of orders in the back office in Arabic, with the status and payment of each"><br><sub>Orders in the back office, in Arabic</sub></td>
    <td width="50%"><img src="docs/images/phones.webp" alt="Three phone screens: the home page in English, and a product and the monitors in Arabic"><br><sub>On a phone</sub></td>
  </tr>
</table>

Names, orders and figures are made up. The repository ships with drawings in place of product photos; the [live demo](https://gearage-store.vercel.app) shows official pictures for 46 products.

## Highlights

- **No overselling.** Stock moves inside database transactions with row locks taken in a fixed order. Concurrency tests race buyers, reservations, payments, cancellations and expiry jobs against each other.
- **Bundles without stock drift.** A bundle has no stock number of its own: availability is computed from its parts in SQL, and an order snapshots the price, VAT, discount share and cost of each part, so later catalog edits never change a past order.
- **Payments that never trust the browser.** Only a signed webhook can mark an order as paid. Events are idempotent, amounts are matched, and late, duplicate or after-cancel payments each have a defined outcome.
- **Gift card codes treated like cash.** Encrypted under a key of their own, given to an order in the same transaction that records its payment, shown only to the buyer, with every look counted. The database refuses to commit when stock and free codes differ.
- **Arabic as a first-class language.** Right-to-left layout, normalized Arabic search with typo tolerance, bilingual emails and invoices. A third language is one entry and one file of translations.
- **Built for a bad day.** 1,000 robots with a connection and a mailbox each get 30 accounts and cannot empty the stock with unpaid orders, while known customers go on shopping. A test runs that attack.
- **Accounts that leak nothing.** Argon2id with a versioned pepper, breached-password check, progressive lockout, and the same answer whether or not an address has an account.
- **Checked on every push.** 1,444 unit tests, 837 database tests and 1,739 end-to-end tests, including accessibility and responsive matrices in both languages.

## Features

| Area              | What works today                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog           | Nested categories, filters built from each category's specs, URL-synced sorting and paging, product pages in tabs with a picture gallery, specs, feature sheets and links to similar products                                                                                                                                                                                                                                     |
| Bundles           | Parts table, compatibility check (socket, RAM type, PSU wattage and more), savings against buying the parts separately                                                                                                                                                                                                                                                                                                            |
| PC Builder        | Shows only parts that fit the ones already chosen, estimates power use, keeps the build in a link that can be shared, fills the cart in one step. Monitor, keyboard, mouse and headset fold out as extras                                                                                                                                                                                                                         |
| Search            | Postgres full-text and trigram search in English and Arabic, synonyms, suggestions, model numbers matched however they are typed                                                                                                                                                                                                                                                                                                  |
| Discovery         | Compare up to four products, recently viewed, best sellers, most viewed, deals, new arrivals                                                                                                                                                                                                                                                                                                                                      |
| Cart and checkout | Guest cart merged at sign-in, live price and stock notes, promo codes, shipping zones by governorate, Cash on Delivery, card payment (Paymob) and transfers confirmed by staff                                                                                                                                                                                                                                                    |
| Gift cards        | Regional and global cards with the game points each one gives, codes delivered on payment, a recording notice before the first look, problem reports answered with a new code or a refund, daily limits and a check for large orders                                                                                                                                                                                              |
| Orders            | Status timeline, tracking, cancellation, returns per component, refunds, bilingual invoices and credit notes, serial numbers and warranty end dates. An open order shows its new status by itself                                                                                                                                                                                                                                 |
| Accounts          | Email verification by code, password reset, email change with undo, address book, device list, security activity, data export, account deletion                                                                                                                                                                                                                                                                                   |
| Engagement        | Reviews from customers who received the product, helpful votes, common questions on product pages, wishlist, back-in-stock alerts, notification choices with consent history                                                                                                                                                                                                                                                      |
| Back office       | Staff, administrators and one protected owner, a second sign-in step, orders and returns that update by themselves, refunds, stock counts, products and bundles with live margin, picture uploads, CSV import, promo codes, shipping, reviews, common questions, messages, gift card codes, pausing orders and payment methods, limits and a switch against robots, sales overview, visitor numbers without cookies, activity log |
| Trust             | Versioned legal texts that staff edit and customers agree to again after every change, contact form, questions, branches with a map, newsletter with confirmation                                                                                                                                                                                                                                                                 |
| Operations        | Public status page, health endpoints, email outbox with retries, scheduled jobs, error reporting, product feed for Google Merchant Center, staff command line for emergencies                                                                                                                                                                                                                                                     |
| Interface         | Light and dark themes, WCAG 2.2 AA checks, layouts from 320px to ultra-wide, localized metadata, sitemap and JSON-LD                                                                                                                                                                                                                                                                                                              |

## Stack

| Layer        | Choice                                                       | Why                                                                                                                  |
| ------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Application  | Next.js 16 (App Router), React 19, TypeScript strict         | One codebase for pages, API and jobs; Server Components by default ([ADR 0001](docs/adr/0001-modular-monolith.md))   |
| Database     | PostgreSQL, Prisma 7                                         | Transactions, row locks, constraints and search in one place; raw SQL where Prisma is not enough                     |
| Auth         | Better Auth behind the app's own Server Actions              | Maintained, self-hosted, and its HTTP handler stays unmounted ([ADR 0002](docs/adr/0002-auth-better-auth.md))        |
| Payments     | Paymob behind a provider interface                           | Available in Egypt; a mock gateway covers development and tests ([ADR 0004](docs/adr/0004-payments-paymob.md))       |
| Email        | Brevo through an outbox table                                | Free tier, retries, and nothing is lost when the provider is down ([ADR 0022](docs/adr/0022-email-and-outbox.md))    |
| Rate limits  | Upstash Redis with a Postgres fallback                       | Works without a paid service ([ADR 0021](docs/adr/0021-rate-limiting.md))                                            |
| Interface    | Tailwind CSS 4, Radix UI, next-intl, IBM Plex Sans (+Arabic) | Accessible primitives, design tokens, full RTL ([ADR 0012](docs/adr/0012-design-tokens-theming-and-brand-config.md)) |
| Client state | Zustand, TanStack Query, React Hook Form, Zod                | Small stores, server state kept separate, validation shared by client and server                                     |
| Quality      | Vitest, Testing Library, Playwright, axe, ESLint, Commitlint | Unit, database and browser tests, plus lint rules that enforce the architecture                                      |

## Architecture

A modular monolith with layers enforced by ESLint: business rules are pure TypeScript, services orchestrate them, and only repositories talk to the database.

```mermaid
flowchart LR
  Browser -->|Server Components, Server Actions, Route Handlers| App["app/ and features/"]
  App --> Services[server/services]
  Services --> Domain["domain/ (pure rules)"]
  Services --> Repos[server/repositories]
  Repos --> DB[(PostgreSQL)]
  Services --> Pay[Payment provider: Paymob or mock]
  Pay -->|signed webhook| App
  Services --> Outbox[Email outbox] --> Brevo
  Cron[Scheduled jobs] -->|bearer secret| App
```

```text
src/app         routes, layouts, API handlers
src/features    UI and Server Actions per feature
src/domain      pure business rules: money, pricing, stock, promo, orders, payments, returns
src/server      services, repositories, auth, payments, email, jobs, storage
src/design      design tokens and contrast checks
prisma          schema, SQL migrations, seed data
tests           database and end-to-end tests
docs            decisions (ADRs), security, seeding, assets
```

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Data model

The main tables; the complete schema is in [`prisma/schema`](prisma/schema).

```mermaid
erDiagram
  CATEGORY ||--o{ PRODUCT : contains
  CATEGORY ||--o{ SPEC_DEFINITION : defines
  BRAND |o--o{ PRODUCT : makes
  PRODUCT ||--o{ BUNDLE_ITEM : "bundle of"
  PRODUCT ||--o| INVENTORY : "stock of"
  PRODUCT ||--o{ REVIEW : receives
  USER ||--o{ ADDRESS : saves
  USER ||--o{ LEGAL_ACCEPTANCE : agrees
  LEGAL_VERSION ||--o{ LEGAL_ACCEPTANCE : "agreed to in"
  USER ||--o| CART : has
  CART ||--o{ CART_ITEM : holds
  USER |o--o{ ORDER : places
  ORDER ||--o{ ORDER_ITEM : contains
  ORDER_ITEM ||--o{ ORDER_ITEM_COMPONENT : "snapshot of parts"
  ORDER_ITEM_COMPONENT ||--o{ ORDER_ITEM_SERIAL : "sent as"
  ORDER ||--o{ ORDER_STATUS_EVENT : records
  ORDER ||--o{ ORDER_NOTE : "discussed in"
  ORDER ||--o{ PAYMENT : "paid by"
  ORDER ||--o{ STOCK_RESERVATION : holds
  ORDER ||--o{ RETURN_REQUEST : "returned by"
  RETURN_REQUEST ||--o{ RETURN_ITEM : lists
  ORDER ||--o{ REFUND : "refunded by"
  ORDER ||--o| INVOICE : documents
  INVOICE ||--o{ CREDIT_NOTE : "corrected by"
  PROMO_CODE ||--o{ PROMO_REDEMPTION : "used in"
```

## Getting started

You need Node 22 (22.22.2 or newer, below 23) and PostgreSQL. CI runs on PostgreSQL 17.

```bash
git clone https://github.com/youssefry01/gearage.git
cd gearage
cp .env.example .env
```

In `.env`, set `DATABASE_URL` and `DIRECT_URL` for your database, then generate `CRON_SECRET`, `AUTH_SECRET` and `PASSWORD_PEPPER` with `openssl rand -hex 32` (a different value for each). No local PostgreSQL? `docker compose up -d` starts one with user, password and database all named `gearage`.

```bash
npm ci
npx prisma migrate dev     # creates the tables
npm run db:seed            # demo catalog
npm run dev                # http://localhost:3000
```

Everything runs without outside accounts: emails are written to `.emails/` and their text, with the code or link, is printed in the server log. Set `PAYMENT_PROVIDER=mock` to try card payment.

**The back office** is at `/en/admin`. Register an account, then make it the first administrator with `npm run ops -- staff grant you@example.com admin` and sign in again. It asks you to set up a code app such as Google Authenticator and gives you recovery codes, which open it without the phone ([ADR 0068](docs/adr/0068-another-way-into-the-back-office.md)).

**Demo data.** The seed creates 53 categories, 28 brands, 122 products, 6 PC bundles and 56 gift cards, and is safe to run again. It creates 3 sample branches and no users, orders or reviews. Prices follow Egyptian shops at the end of December 2026, are not kept up to date, and some specs are flagged for checking ([docs/SEEDING.md](docs/SEEDING.md)). The pictures are generated placeholders ([docs/ASSETS.md](docs/ASSETS.md)).

**Safety.** `prisma migrate dev`, `migrate reset`, `db push`, `db seed`, `db execute` and `prisma studio` refuse to run against a database that is not local (`prisma/guard.ts`).

## Environment variables

All variables are validated at startup (`src/lib/env.ts`). Real values never go into the repository; [`.env.example`](.env.example) documents each one.

| Variable                                                                                   | Required             | Purpose                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                             | yes                  | Runtime Postgres URL (pooled in production)                                                                                                                                                                             |
| `DIRECT_URL`                                                                               | no                   | Unpooled or session-pooled URL for migrations (falls back to `DATABASE_URL`)                                                                                                                                            |
| `CRON_SECRET`                                                                              | yes                  | Bearer secret for `/api/cron/*`, min 32 chars                                                                                                                                                                           |
| `APP_URL`                                                                                  | no                   | Public base URL for metadata and absolute links (default: the Vercel project's domain, else `http://localhost:3000`)                                                                                                    |
| `LOG_LEVEL`                                                                                | no                   | `debug` / `info` / `warn` / `error`                                                                                                                                                                                     |
| `ENABLE_STYLEGUIDE`                                                                        | no                   | `1` exposes `/{locale}/styleguide` outside `next dev` (e2e on a production build). Keep `0` in production                                                                                                               |
| `TEST_DATABASE_URL`                                                                        | no                   | Database for `npm run test:db`. Must be local and end in `_test`. Default: `DATABASE_URL` with the database `gearage_test`                                                                                              |
| `STORAGE_PROVIDER`                                                                         | prod                 | `local` (default) or `supabase`. Vercel needs `supabase`: its disk is read-only ([ADR 0048](docs/adr/0048-image-storage.md))                                                                                            |
| `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` / `SUPABASE_BUCKET`                                | with `supabase`      | Project address, secret key (server only) and a public bucket (default `images`)                                                                                                                                        |
| `STORAGE_LOCAL_DIR` / `STORAGE_PUBLIC_BASE_URL`                                            | no / with `supabase` | Where the local provider writes (`public/uploads`), and the address pictures are served from (`/uploads`, or the bucket's public https address). Also read at build time                                                |
| `CATALOG_DEMO_NOTICE`                                                                      | no                   | `true` (default) shows a "demo catalog" notice because the seed is illustrative. Set `false` only at launch, after real prices and verified specs (see the launch checklist in HANDOFF.md)                              |
| `AUTH_SECRET`                                                                              | yes                  | `openssl rand -hex 32` (32+ chars). Derives the keys that hash IPs/emails for rate limits and view counts; signs sessions. Local and production                                                                         |
| `PASSWORD_PEPPER`                                                                          | yes                  | `openssl rand -hex 32`, a different value. Argon2 pepper, version 1. **Losing or changing it invalidates every stored password**; back it up before the first real user ([ADR 0003](docs/adr/0003-password-hashing.md)) |
| `GIFT_CODE_KEY`                                                                            | For gift cards       | Encrypts gift card codes. Losing it loses every code. A hosted store refuses to store codes without it. Rotation: see `.env.example`                                                                                    |
| `PASSWORD_PEPPER_V2`, `PASSWORD_PEPPER_CURRENT_VERSION`                                    | no                   | Pepper rotation only (default current version `1`). Never remove an old pepper while hashes use it                                                                                                                      |
| `TRUST_PROXY_HEADERS`                                                                      | no                   | `1` only behind exactly one proxy that sets the client IP. Vercel is detected automatically. Default `0`                                                                                                                |
| `EMAIL_PROVIDER`                                                                           | no                   | `log` (writes to `.emails/`, no account) or `brevo`. Blank: brevo if `BREVO_API_KEY` is set, else log. Production refuses `log`                                                                                         |
| `BREVO_API_KEY`                                                                            | prod                 | Brevo, SMTP & API, API keys. Optional locally (use `log`)                                                                                                                                                               |
| `EMAIL_FROM`                                                                               | with brevo           | A sender verified in Brevo (Senders, domains). **Before launch:** authenticate your own domain (DKIM/DMARC) and send from it                                                                                            |
| `EMAIL_FROM_NAME` / `EMAIL_REPLY_TO`                                                       | no                   | Display name (default: the store name from the brand config) / reply address                                                                                                                                            |
| `EMAIL_LOG_DIR`                                                                            | no                   | Where the log provider writes (default `.emails`, gitignored)                                                                                                                                                           |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`                                      | prod (recommended)   | Upstash console, REST API (not the `redis://` URL). Both or neither. Without them the Postgres limiter is used alone ([ADR 0021](docs/adr/0021-rate-limiting.md))                                                       |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`                                              | prod (recommended)   | Cloudflare dashboard, Turnstile (free). Bot check on the sign-up form. Both or neither ([ADR 0063](docs/adr/0063-protection-against-robots.md))                                                                         |
| `EMAIL_DAILY_LIMIT`                                                                        | no                   | Emails your plan sends in a day (default 300, Brevo free). Half is kept for customers                                                                                                                                   |
| `PAYMENT_PROVIDER`                                                                         | optional             | `paymob`, `mock` (development only, refused in production) or `none`/blank for Cash on Delivery only. Tests always use the mock ([ADR 0036](docs/adr/0036-card-payments.md))                                            |
| `PAYMOB_SECRET_KEY` / `PAYMOB_PUBLIC_KEY` / `PAYMOB_HMAC_SECRET` / `PAYMOB_INTEGRATION_ID` | with `paymob`        | Paymob dashboard (use sandbox keys until launch). All four are required when `PAYMENT_PROVIDER=paymob`; `PAYMOB_BASE_URL` defaults to `https://accept.paymob.com`                                                       |
| `SENTRY_DSN`                                                                               | no                   | Reports server errors to Sentry, without personal data. Blank: log only                                                                                                                                                 |
| `NEXT_PUBLIC_ANALYTICS`                                                                    | no                   | `vercel` loads Vercel Web Analytics for visitors who agreed. Default `none`                                                                                                                                             |
| `TEST_MODE`, `RATE_LIMIT_SCALE`                                                            | never by hand        | Set by vitest and Playwright: force the log email provider, disable Upstash and Brevo, and scale rate limits for parallel e2e. Refused in production                                                                    |

**Never lose or change `PASSWORD_PEPPER`** once real accounts exist: every stored password would stop working.

## Scripts

| Script                                             | Purpose                                                                                                                                                                                  |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev` / `build` / `start`                  | Next.js                                                                                                                                                                                  |
| `npm run lint` / `typecheck`                       | ESLint (incl. layering rules) / `next typegen` + `tsc`                                                                                                                                   |
| `npm test`                                         | Vitest unit and component tests                                                                                                                                                          |
| `npm run test:e2e`                                 | Playwright: viewport matrix (LTR+RTL), axe, i18n, theme, SEO.                                                                                                                            |
| `npm run tokens:build` / `tokens:check`            | Generate / verify `src/styles/tokens.css` from `src/design/tokens.ts`                                                                                                                    |
| `npm run contrast`                                 | WCAG AA gate for every token pair in both themes                                                                                                                                         |
| `npm run brand:check`                              | Fails if the store name is hardcoded outside config/messages/docs                                                                                                                        |
| `npm run i18n:review` / `i18n:review:check`        | Regenerate / verify docs/I18N_REVIEW.md (Arabic copy waiting for native review)                                                                                                          |
| `npm run test:db`                                  | DB-backed tests (stock, concurrency, constraints, views) on the separate `gearage_test` database only                                                                                    |
| `npm run giftcards:art`                            | Draws the sample gift card pictures again                                                                                                                                                |
| `npm run brand:assets`                             | Re-derive `public/brand/*` and favicons from `design/brand-source/`                                                                                                                      |
| `npm run format` / `format:check`                  | Prettier                                                                                                                                                                                 |
| `npm run db:migrate` / `db:deploy` / `db:validate` | Prisma                                                                                                                                                                                   |
| `npm run db:seed`                                  | Idempotent catalog seed (local database only; see [docs/SEEDING.md](docs/SEEDING.md))                                                                                                    |
| `npm run search:try -- "query"`                    | Run the real search pipeline against `DATABASE_URL` (read-only): tier, matches, top results                                                                                              |
| `npm run auth:bench`                               | Argon2id timing on THIS machine (hash and verify medians, p95) and which native binary loaded. `-- --runs 30 --memory 65536 --time 3` to try other parameters                            |
| `npm run email:test -- you@example.com`            | Send one real test email through the configured provider (`--locale ar` for Arabic) and print Brevo's message id or the exact failure; with `EMAIL_PROVIDER=log` it writes to `.emails/` |
| `npm run hosting -- <command>`                     | Sets up the hosted store from `.env.hosting`: `init`, `check`, `setup`, `cards`, `products`, `gift-cards`, `pictures`, `admin <email>` ([Deployment](#deployment))                       |
| `npm run ops -- <command>`                         | Staff work from a terminal: `staff grant <email> admin`, `staff owner`, `staff reset`, returns, refunds, order steps (see `scripts/ops.ts`; a non-local database needs `--production`)   |
| `npm run db:seed:demo -- <host>`                   | Fill an EMPTY hosted database with the sample catalog                                                                                                                                    |
| `npm run seed:docs` / `seed:docs:check`            | Regenerate / verify the generated block of docs/SEEDING.md (specs to verify)                                                                                                             |

## Testing

| Suite      | Command            | Covers                                                                                                             |
| ---------- | ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Unit       | `npm test`         | Business rules, components, translations, configuration                                                            |
| Database   | `npm run test:db`  | Real PostgreSQL: stock, concurrency, constraints, orders, payments, returns, search                                |
| End to end | `npm run test:e2e` | Real browser: shopping and account flows, accessibility (axe), responsive layouts, English and Arabic, both themes |

- **Database tests** use a separate database, `gearage_test` by default, which they create and wipe. They refuse any database that is not local, does not end in `_test`, or is your development one.
- **End-to-end tests** need `npx playwright install chromium` once and a seeded database. Against a production build: `npm run build && E2E_PROD=1 npm run test:e2e`.
- **Tests never send real email** or reach Upstash or Paymob, whatever `.env` contains.
- **CI** ([ci.yml](.github/workflows/ci.yml)) runs the checks, a build with no environment variables, unit tests on Linux and Windows, database tests, a migration drift check, a dependency audit and the end-to-end suite.

## Migrations

Migrations are hand-written SQL. The schema also uses features Prisma does not model: check constraints, triggers, views, partial unique indexes and search indexes. To confirm that the SQL still matches the Prisma schema:

```bash
npx prisma migrate dev
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --exit-code
```

The second command exits with 0 when they match and 2 when they differ. If `migrate dev` offers to create a migration or reset the database, answer no and compare the SQL with the schema first. Production is migrated only with `npx prisma migrate deploy`.

## Security

Account, checkout and back office pages run only scripts that carry a one-time value. Staff sign in with a second step, and everything they change is logged. Authorization is checked in every mutation, and an id that belongs to someone else answers like one that does not exist. Emailed links are consumed only on submit, never on open. Rate limits store hashed addresses, sessions store no IP or raw browser string, and database triggers block edits to placed order lines and issued invoices. The threat table and the proof for each row are in [docs/SECURITY.md](docs/SECURITY.md).

Please report vulnerabilities privately to the repository owner, not in a public issue.

## Deployment

The target is Vercel for the app and Supabase for PostgreSQL and pictures. Both have a free plan that is enough for a demo.

1. **Accounts.** A Supabase project (region Ireland, next to the `dub1` functions in `vercel.json`: change both together; a database password of letters and digits) and a Brevo account with a verified sender. In Brevo, switch off the blocking of unknown IP addresses for API keys: Vercel's addresses change.
2. **Settings.** `npm run hosting -- init` writes `.env.hosting` with new secrets. Fill in the five values at its top, then run `npm run hosting -- check`: it completes the file and tries the database, the storage and the sender. Back the file up in a password manager.
3. **Database and pictures.** `npm run hosting -- setup` creates the tables and the public `images` bucket, and loads the sample catalog into an empty database. Do this before the first deployment: the build reads the catalog.
4. **Vercel.** Import the repository and `.env.hosting`, for the Production environment. An incomplete or unsafe setup stops the build and says why, so the previous release stays online. Its address comes from Vercel; set `APP_URL` only to force another one. Only `main` is deployed, so no other branch can reach the live database.
5. **Schedule.** Add the repository secrets `APP_URL` and `CRON_SECRET` for the 10-minute jobs in [cron-tick.yml](.github/workflows/cron-tick.yml). The store also runs these jobs itself while people use it, so a late schedule harms nothing; it covers the quiet hours.
6. **First administrator.** Register on the site, then run `npm run hosting -- admin <email>`. This first administrator becomes the owner when the code app is set up ([ADR 0064](docs/adr/0064-store-owner.md)).
7. **Check.** `/api/health/ready` answers, `/en/status` is green, a test order arrives in the back office, and its email arrives in a real inbox.

**Card payments (optional).** `npm run hosting -- cards` adds the Paymob settings to `.env.hosting`. With Paymob's free test keys the checkout says that no money moves and shows the test card. Live keys are refused while the catalog is a demo. Add the same settings in Vercel and redeploy.

Later releases: run `npm run hosting -- setup` when there is a new migration, and `npm run hosting -- products` and `-- pictures` when the sample catalog grew, then push. A migration that removes something the running version still reads is applied after the new version is online. Connections to Supabase are always encrypted and checked against its own certificate authority (`src/server/db/connection.ts`), and its public data API has no access to the tables.

A server of your own works too: Node 22, PostgreSQL, `npm run build`, `npm run start` behind one HTTPS proxy, with `TRUST_PROXY_HEADERS=1`. `STORAGE_PROVIDER=local` is then fine.

Vercel's free plan is for non-commercial use. Before selling for real, clear the [launch checklist](HANDOFF.md#6-launch-checklist): real prices and photos, verified specs, legal and native Arabic review, an authenticated email domain and live payment credentials.

## Roadmap

The planned scope is built; [HANDOFF.md](HANDOFF.md#2-milestones) lists the milestones and [CHANGELOG.md](CHANGELOG.md) what each added. Open:

- [ ] Licensed manufacturer pictures for the products that still have drawings

Ideas for later: installments, abandoned cart reminders.

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Decisions (ADRs)](docs/adr) · [Security](docs/SECURITY.md) · [Seeding](docs/SEEDING.md) · [Images and assets](docs/ASSETS.md) · [Brand](docs/BRAND.md) · [Search quality](docs/SEARCH_QUALITY.md) · [Paymob test payment](docs/PAYMOB_SANDBOX.md) · [Manual tests](docs/MANUAL_TESTS.md) · [Arabic review list](docs/I18N_REVIEW.md) · [Project status](HANDOFF.md) · [Changelog](CHANGELOG.md)

The store name is a working name kept in one place, [`src/config/brand.ts`](src/config/brand.ts).

## License

MIT. See [LICENSE](LICENSE).
