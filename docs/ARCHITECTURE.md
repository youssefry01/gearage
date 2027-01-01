# Architecture

One Next.js (App Router) application with strict layers inside: a modular monolith ([ADR 0001](adr/0001-modular-monolith.md)). This
page is a map. The reasons are in the [ADRs](adr).

```mermaid
flowchart LR
  Browser -->|Server Components, Server Actions, Route Handlers| App["app/ + features/"]
  App --> Services[server/services]
  Services --> Repos[server/repositories]
  Services --> Domain["domain/ (pure TypeScript)"]
  Repos --> DB[(PostgreSQL)]
  Services --> Out[Brevo, Paymob, Supabase Storage]
  Paymob -->|signed webhook| App
  Cron[Vercel daily, GitHub every 10 minutes, visits] --> App
```

## Layers (enforced by ESLint)

| Layer                              | May import                           | Must not import                                         |
| ---------------------------------- | ------------------------------------ | ------------------------------------------------------- |
| `domain/`                          | itself only                          | next, react, Prisma, pg, `server/`, `features/`, `lib/` |
| `server/`                          | `domain/`, `lib/`, itself            | `features/`, `components/`, `app/`                      |
| `app/`, `features/`, `components/` | `server/services`, `domain/`, `lib/` | `server/repositories`, `server/db`, Prisma              |

- **Services** hold what the store does and know no framework. They take plain values, an explicit `now` and, where several must succeed together, a transaction.
- **Server Actions** are thin: they check who is asking, validate, and call one service ([ADR 0013](adr/0013-server-side-structure.md)).
- **Answers** of the API are `{ ok: true, data }` or `{ ok: false, error: { code, message, details? } }`. Expected failures are an `AppError`.

## Request to page

- Every page lives under `src/app/[locale]/`: `(store)` for shoppers, `(admin)` for staff. `src/proxy.ts` picks the language and sets the Content Security Policy.
- **Languages** are listed in `src/i18n/locales.ts`. Interface texts live in `messages/`, texts of the owner are read through `src/i18n/text.ts` and fall back to English. The steps for a new language are in [ADR 0060](adr/0060-adding-a-language.md).
- **Cached pages** (home, guides) never contain anything personal. The header asks `/api/account/state` after the page loads, hearts ask `/api/account/saved`, and the cart asks `/api/cart` ([ADR 0028](adr/0028-header-account-menu-and-state.md)).
- **Pages per request:** listings, products, search, account, checkout and the back office.
- **Categories and products** are made per visit, but what they read comes from a shared cache that is renewed every five minutes ([ADR 0058](adr/0058-shared-cache-for-the-catalog.md)). The cart and the checkout never use it.
- A staff change calls `refreshCatalog()`, so cached pages and values are renewed on the next visit. An order or a review renews only its products.
- **Open order pages** ask twice a minute whether anything changed and are read again only then (`features/live`, [ADR 0067](adr/0067-pages-that-update-by-themselves.md)). There is no WebSocket.

## Data

- `prisma/schema/*.prisma` describes the tables. Migrations are written by hand because they also hold checks, triggers, views and search indexes ([ADR 0014](adr/0014-catalog-schema-and-db-testing.md)).
- **Derived, never stored:** what can be bought (`product_availability`) and what it costs (`product_pricing`), for parts and bundles alike.
- **Gift cards** ([ADR 0059](adr/0059-gift-cards.md)): an order holds goods or gift cards (`digital`), never both. `gift-code.service.ts` gives a paid order its codes and shows one to its buyer; `gift-code-staff.service.ts` uploads, withdraws and answers reports; `transfer.service.ts` confirms money from outside the site. `src/server/security/code-box.ts` is the only place that can read a code.
- **Snapshots, never references:** an order copies names, prices, VAT, shares and the address.
- Money is a whole number of piastres and only passes through `domain/money`. Times are UTC and set by the code.
- Editable settings are rows of `store_setting`, read through `store-settings.service.ts` with safe defaults: contact, seller, delivery threshold, header lines, taking orders, payment methods, gift cards, protection against robots, search engines.

## Protection

- **Who may do what** in the back office is one table in `domain/staff.ts`, checked by every page and action and shown on the Staff page. One administrator is the owner, out of reach for the others ([ADR 0064](adr/0064-store-owner.md)).
- **Robots:** limits for the whole store on sign-ups, emails and unpaid orders, with a switch for an attack ([ADR 0063](adr/0063-protection-against-robots.md)).

## Background work

- Email goes through an outbox and is sent after the answer; failures are tried again ([ADR 0022](adr/0022-email-and-outbox.md)).
- Jobs are listed in `src/server/jobs/registry.ts`. Each may run twice without harm, and nothing is wrong when one is late ([ADR 0007](adr/0007-background-jobs-and-cron.md)).

## Outside services

Each is used in one place, behind an interface, and the store runs without it in development.

| Service          | For                  | Without it                                   |
| ---------------- | -------------------- | -------------------------------------------- |
| PostgreSQL       | Everything           | The store does not run                       |
| Supabase Storage | Pictures             | Files on the local disk                      |
| Brevo            | Email                | Emails are written to `.emails/`             |
| Paymob           | Card payment         | A stand-in gateway, or Cash on Delivery only |
| Upstash          | Rate limits          | PostgreSQL does it                           |
| Turnstile        | Bot check on sign-up | The store-wide limits still hold             |
| Sentry           | Error reports        | The server log                               |

## Interface

- Colors, sizes and contrast rules come from `src/design/tokens.ts`, which generates `src/styles/tokens.css` ([ADR 0012](adr/0012-design-tokens-theming-and-brand-config.md), [ADR 0052](adr/0052-neutral-redesign.md)).
- The store's name, logo and default texts are in `src/config/brand.ts` ([BRAND.md](BRAND.md)). Every path is in `src/config/routes.ts` or `src/config/admin-routes.ts`.
- Words are in `messages/en.json` and `messages/ar.json`, with the same keys (tested).

## Configuration

`src/lib/env.ts` validates every variable at startup and stops an unsafe production setup before it is built. The [README](../README.md#environment-variables) lists them.
