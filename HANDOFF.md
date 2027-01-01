# HANDOFF

> Where the project stands and how to work on it. Keep it short and current: reasons belong in the [ADRs](docs/adr), what changed in [CHANGELOG.md](CHANGELOG.md).

## 1. Status

- **Everything planned is built** (M1 to M16) and online as a demo at [gearage-store.vercel.app](https://gearage-store.vercel.app): the store, accounts, checkout with Cash on Delivery, cards and transfers, gift cards with codes, orders, returns, invoices, the back office, legal texts, the PC Builder and the hardening.
- **Not done, because it needs a person, an account or a device:** see the launch checklist in section 6.
- The catalog is sample data; its pictures are drawn placeholders, and on the hosted demo official ones for 46 products (docs/ASSETS.md). The store says so on every catalog page until `CATALOG_DEMO_NOTICE=false`.

## 2. Milestones

| Milestone | What it delivered                                                                                                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1        | Foundations: tooling, CI, design tokens, light and dark themes, English and Arabic (right to left), header, footer, cookie choice                                                        |
| M2        | Catalog schema, stock with row locks, bundles without a stock number of their own, compatibility rules, seed data                                                                        |
| M3        | Listings with filters, home page, product and bundle pages                                                                                                                               |
| M4        | Search in both languages with typo tolerance, compare, recently viewed                                                                                                                   |
| M5        | Accounts: verification, sign-in with lockout, reset, email change with undo, devices, address book                                                                                       |
| M6        | Shipping zones, cart, promo codes, Cash on Delivery checkout, order history                                                                                                              |
| M7        | Card payments (Paymob) with signed webhooks, status page                                                                                                                                 |
| M8        | Reviews, wishlist, stock alerts, notifications, data export and deletion, returns, refunds, invoices                                                                                     |
| M9        | Back office: roles, two-step sign-in, audit log, orders, returns, refunds, stock, overview                                                                                               |
| M10       | Back office catalog: products, bundles, pictures, categories, brands, tags, CSV; the PC Builder                                                                                          |
| M11       | Back office for promo codes, shipping, customers, reviews, messages, content and settings; versioned legal texts                                                                         |
| M12       | Trust pages: legal texts, contact, questions, branches with a map, about, newsletter; serial numbers and warranty dates                                                                  |
| M13       | Hardening: security policy and headers, error reporting, hosted image storage, product feed, installable app, documentation                                                              |
| M14       | New look, product pages in tabs with a gallery, reviews from customers only, pausing orders, a visitors page                                                                             |
| M15       | Gift cards with encrypted codes, payment methods that can be paused, a shared cache for the catalog, ready for more languages                                                            |
| M16       | Protection against groups of robots, a protected owner, fixed questions on product pages, controllers and more products, extras in the PC Builder, order pages that update by themselves |

## 3. Decisions

| Area        | Decision                                                                                                                                                                                     |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App         | One Next.js application with strict layers, no separate backend (ADR 0001)                                                                                                                   |
| Database    | PostgreSQL through Prisma, raw SQL for locks, views and search; hand-written migrations (ADR 0014)                                                                                           |
| Accounts    | Better Auth behind our own `getSession()` (ADR 0002, 0024). Checkout needs a verified email; a guest cart merges at sign-in                                                                  |
| Payments    | Cash on Delivery, cards through Paymob behind an interface (ADR 0036), and transfers confirmed by staff, each with a switch (ADR 0059). Live cards need a merchant account, which has fees   |
| Gift cards  | Codes encrypted under a key of their own, given to an order in the transaction that records its payment, never in an email (ADR 0059)                                                        |
| Stock       | Cash on Delivery takes stock when the order is placed; a card order holds it for 30 minutes, then takes it (ADR 0008)                                                                        |
| Search      | One document per product in both languages, with typo tolerance and synonyms, kept current by triggers (ADR 0019)                                                                            |
| Email       | Brevo through an outbox with retries (ADR 0022)                                                                                                                                              |
| Rate limits | Upstash, with PostgreSQL behind it (ADR 0021)                                                                                                                                                |
| Robots      | Limits for the whole store on sign-ups, emails and unpaid orders, tested with 1,000 robots; Turnstile optional (ADR 0063)                                                                    |
| Languages   | English and Arabic; the browser's language first, then the visitor's choice (ADR 0006). A new one is an entry and a file of translations (ADR 0060). One address per product, Western digits |
| Look        | Black and white. Orange only for the logo, the cart count and the running slide (ADR 0052)                                                                                                   |
| Hosting     | Vercel and Supabase, both free for a demo. Real sales need a paid plan or another host                                                                                                       |

## 4. Architecture

Pages and actions call services, services call repositories, and only repositories touch the database. Business rules are pure
TypeScript in `src/domain`. ESLint refuses anything else. The map is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 5. Conventions

Conventional commits. No `any`. Zod at every boundary. An authorization check in every mutation. Errors are an `AppError`. A decision
worth explaining gets an ADR in `docs/adr/`; what a visitor or the owner notices goes into the changelog.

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
- **i18n**: no hardcoded UI strings; every message exists in all locales with identical keys/placeholders (test-enforced). Texts of the store's owner go through `src/i18n/text.ts`, never `locale === "ar"` (ADR 0060). Use logical CSS (`ms-`, `ps-`, `start-`, `text-start`), never `left/right`. No letter-spacing on Arabic (the `tracking-display` token is 0 under `:lang(ar)`).
- **Metadata**: pages return `pageMetadata(locale, ...)` from `src/lib/seo.ts`. Never return a partial `openGraph` (Next replaces nested objects).
- **Responsive**: mobile-first; every page works at 320px; no horizontal page scroll. Add new pages to `PAGES` in `tests/e2e/viewports.ts`.
- **Tailwind class order**: Prettier's Tailwind plugin reorders class strings. When scripting edits, rewrite whole files instead of string-replacing class lists.
- **Never bake a display utility into a shared class string** (`inline-flex`, `flex`, `block`) that callers combine with `hidden`: the display utility wins in the generated CSS. This caused two real bugs (wishlist icon on phones, top-bar item on tablets). Put `inline-flex`/`hidden md:inline-flex` on the element itself.
- **Touch targets**: 44px on everything (`min-h-11 min-w-11`; short text links need `min-w-11` too). With a mouse on a wide screen the whole page is one step smaller, so they measure 41px there (ADR 0052). The one exception is the dense desktop top bar, 32px with a mouse and 44px on touch (`pointer-coarse:`). The e2e matrix runs phones/tablets as real touch contexts (`isMobile + hasTouch`) so `(pointer: coarse)` is what is tested.
- **Theme**: `data-theme` is not a React prop on `<html>` and is not persistent DOM state (a locale switch remounts the layout and rebuilds `<html>`'s attributes). `ThemeScript` (server-rendered only, to avoid React 19's script-tag warning) covers first paint; `ThemeSync` re-applies the stored theme in a layout effect.
- **React lint**: `react-hooks/set-state-in-effect` is on. To reset state when a prop changes (e.g. close a menu on navigation), adjust state during render (`if (path !== last) { setLast(path); setOpen(false) }`), not in an effect.
- **E2E robustness**: a hover/click before hydration is lost. Use `openMegaMenu`/`openDrawer` from `tests/e2e/helpers.ts` (they retry until `aria-expanded`/dialog). Specs import `test`/`expect` from `./fixtures` (pre-sets the consent cookie so the banner does not cover pages; opt out with `test.use({ consent: false })`).
- **Links**: every path lives in `src/config/routes.ts` (store) or `src/config/admin-routes.ts` (staff). A public page also goes into `INDEXABLE_PATHS` (`src/lib/sitemap.ts`).
- **Server Actions**: next-safe-action, confined and swappable per [ADR 0013](docs/adr/0013-server-side-structure.md). Services stay framework-free.
- **Money** is integer piastres, only through `domain/money` (allocation by largest remainder, VAT, formatting). Bundle prices and bundle stock are DERIVED (views `product_pricing`, `product_availability`), never stored; each view has a TypeScript twin and a randomized parity test.
- **Time zones**: all times are UTC. SQL uses `timezone('UTC', now())`, raw SQL passes `"...Z"::timestamp` via `utc()`, services take an explicit `now` and set `createdAt` themselves, no CHECK may depend on a `DEFAULT CURRENT_TIMESTAMP`. The DB suite must pass under Node and DB session zones UTC, Africa/Cairo, America/Los_Angeles and Pacific/Kiritimati.
- **Stock changes**: only through `server/services/inventory.service.ts`. Every operation locks inventory rows in ascending product id (`lockInventory`), re-measures under the lock, writes in one transaction (all-or-nothing) and takes an optional `tx` so order creation and stock can share a transaction.
- **Database invariants** (CHECKs, triggers, views) are part of the design (ADR 0014). New constraints get a test in `tests/db/schema.db.test.ts` that attacks them.
- **Migrations are written by hand**, with Prisma's names for keys and indexes. CI compares them with the schema (`migrate diff`).
- **DB tests** live in `tests/db/*.db.test.ts`, run with `npm run test:db` on the separate `gearage_test` database only, and use the helpers in `tests/db/helpers.ts`. Create products concurrently only through `upsert`-based helpers (`makeCategory` is race-safe).
- **Lock order**: cart, then stock in ascending product id, then promo code; cancelling takes the order, then stock (ADR 0033). A new lock must fit in, or two buyers can block each other.
- **Marketing email** needs the person's consent and a way to stop it in every message. The store itself sends only transactional email (`EMAIL_CATEGORIES`, test-enforced); staff export the newsletter list for a sending service.
- **Account emails go to the address on the account at the time.** An email change (ADR 0026) deletes the account's other sessions and its password-reset tokens in the same transaction; anything new that stores a token or a link bound to an address must be invalidated there too.
- **Unlayered CSS beats Tailwind utilities** (utilities live in a layer). Theme-swap rules (logo) are deliberately unlayered.

**Back office** (ADR 0046)

- A new admin page calls `requireStaff(locale, capability, path)` first, and a new admin action is a `staffAction(capability)`. A structure test fails otherwise. Capabilities live in `domain/staff.ts`.
- Every change staff make writes an audit entry in the same transaction (`recordAudit`). Names, never secrets or whole records.
- After a change that shoppers can see, call `refreshCatalog()` so the cached pages are rebuilt.
- A page that should keep itself current gets `<LiveRefresh>` with a stamp read **before** its data (ADR 0067). Not on pages with a form: nobody may lose what they type.
- Errors carry an `issue` code; its text is `Admin.errors.<issue>` in both languages.

**Legal texts** (ADR 0047)

- A published version is never edited: make a new one. Every new version of the terms or the privacy policy asks customers to agree again.
- When you store a new kind of personal data, add it to the export and the deletion (`USER_LINKED_TABLES`, test-enforced) and to the privacy text.

**Security policy** (ADR 0049)

- A new outside origin (image, script, frame) must be added to `src/lib/csp.ts`, with a reason. Pages with personal data belong under `/account`, `/checkout` or `/admin`, where scripts need a nonce.

## 6. Launch checklist

**Before anyone can order for real**

1. Replace the sample catalog: real products, prices, stock, warranty and delivery fees. 56 seeded specs are flagged for checking ([docs/SEEDING.md](docs/SEEDING.md)). Then set `CATALOG_DEMO_NOTICE=false`, which also turns on the product feed and offer data for search engines.
2. Real product pictures, licensed or used with permission ([docs/ASSETS.md](docs/ASSETS.md)). A "was" price must be one the product really had: check the rules of the Consumer Protection Law.
3. A lawyer checks every legal text, which language prevails, the minimum age (16), how long orders are kept after an account is deleted, and whether a licence from the Personal Data Protection Centre is needed (Law 151/2020; data requests are said to need an answer within 6 working days). Then publish the texts in the back office: until then each page says it is a draft.
4. An accountant checks VAT (also on delivery fees), the invoice, gaps in its numbers, and whether an electronic tax invoice (ETA) is required.
5. A native speaker reads the Arabic ([docs/I18N_REVIEW.md](docs/I18N_REVIEW.md)).
6. Fill in **Settings** in the back office: contact details and the seller printed on invoices. An invoice issued without them stays without them.
7. Replace the sample branches and promo codes, and enter the Google Search Console code under **Settings**.

**Hosting** (steps in the [README](README.md#deployment))

8. Back up `PASSWORD_PEPPER` in a password manager before the first registration. Losing it invalidates every password.
9. The same for `GIFT_CODE_KEY`: losing it loses every gift card code. Without it the hosted store refuses to store codes.
10. Authenticate your own domain in Brevo (DKIM, DMARC) and send from it. The free plan sends about 300 emails a day; announcements of legal changes are spread over days for that reason.
11. The schedule in `.github/workflows/cron-tick.yml` needs the repository secrets `APP_URL` and `CRON_SECRET`; until they are set its runs do nothing. The store also runs them itself while people use it (ADR 0007).
12. Vercel's free plan is for non-commercial use. Selling needs a paid plan or another host. Supabase's free plan pauses when idle and has no point-in-time backups.

**Card payments**

13. Open a Paymob merchant account, replace the test keys with live ones, and set the callback address on the live integration. Test mode is proven on the hosted demo ([docs/PAYMOB_SANDBOX.md](docs/PAYMOB_SANDBOX.md)).

**Gift cards** ([ADR 0059](docs/adr/0059-gift-cards.md))

14. Buy codes only from authorised distributors and keep their invoices. Riot, Valve, Roblox and Sony each have their own rules for resellers and for their marks.
15. Ask Paymob whether your account may sell digital goods and vouchers. Set a low amount under **Settings, Gift cards**, so larger orders wait for you.
16. The lawyer (3) also checks the rule that a claim needs a recording: it may not take away a buyer's legal rights. The accountant (4) checks VAT on vouchers; the sample cards are marked as exempt.
17. Check every sample price, amount, region and number of points against what you can really buy. Roblox has been blocked in Egypt since February 2026: decide with the lawyer whether to sell it.

**Needs a person or a device:** [docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md) (real inbox, phone, printer, screen reader).

## 7. Running the store

- **First administrator:** register, verify the email, then `npm run ops -- staff grant you@example.com admin`. The next sign-in asks to set up a code app. Everyone else gets a role under **Staff**.
- **Lost phone:** type a recovery code instead of the code from the app, then set up the new phone on the page that opens (**Your sign-in**, also behind your name at the top; new recovery codes are there too, ADR 0068). Without recovery codes: someone else under **Staff**, "Reset code app" (for an administrator only the owner), or `npm run ops -- staff reset you@example.com`, which is the only way for the owner.
- **Owner:** one administrator nobody else can change or remove, and the only one who adds, changes or removes administrators (ADR 0064). Hand the store over under **Staff**, "Make owner", or with `npm run ops -- staff owner you@example.com`.
- **Roles:** staff run orders, returns, stock, products, customers, reviews, common questions and messages. Administrators also handle refunds, gift card codes, transfers, promo codes, shipping, settings, legal texts, access for staff and the activity log. The full table is on the **Staff** page, made from the rules themselves.
- **Every working day:** Overview shows new orders, returns to decide, refunds owed (send within 7 days), low stock and unread messages. **Visitors** shows who comes, from where, and what they searched for in vain.
- **Gift cards:** upload codes on the product's page; a reference may follow each code after a comma. **Gift card codes** shows what is left, **Code problems** the reports to answer.
- **Transfers:** switch them on under **Settings, Payment methods**. When the money has arrived, open the order and write down its reference: goods go on, codes are delivered.
- **Attack by robots:** you get an email when a store-wide limit is reached. Then: (1) **Settings, Protection against robots**: switch on "Under attack"; (2) Vercel, Firewall: switch on **Attack Mode** (free), which checks every visitor before the store is reached; (3) **Orders, New**: select the fake ones, cancel them together and stop those accounts. Switch both off afterwards. Setting the two free Turnstile keys beforehand makes most of this unnecessary (ADR 0063).
- **Turnstile keys** (free, once): in the Cloudflare dashboard open Turnstile, **Add widget**, hostname without `https://` (now `gearage-store.vercel.app`; add your own domain when there is one), mode **Managed**. Put the two keys into Vercel as `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` for Production and redeploy. The store works on any host; it need not be on Cloudflare.
- **Upstash keys** (free, once): create a Redis database in Ireland (eu-west-1), next to the store's functions, and copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` from its **Connect** section into Vercel. Counting requests then costs the main database nothing.
- **Pausing orders:** for the whole store under **Settings**, for a product in its editor or the product list (ADR 0055).
- `npm run ops` still does the order and return work from a terminal, for an emergency.

## 8. Environments

- Local: `.env` (from `.env.example`) with a local Postgres. Avoid a file called `.env.production`: `next build`/`start` load it.
- Production: `npm run hosting` (`init`, `check`, `setup`, `admin`) works from `.env.hosting`, which is also what Vercel imports. `products`, `gift-cards` and `pictures` bring new samples to a running store and leave changed ones alone. Supabase `DATABASE_URL` = transaction pooler (6543), `DIRECT_URL` = session pooler (5432); the `db.*` address needs IPv6. `APP_URL` defaults to the Vercel domain. Only `main` deploys. `ENABLE_STYLEGUIDE` stays `0`.
- Migrations: local `prisma migrate dev`; production **only** `prisma migrate deploy`. `prisma/guard.ts` refuses `migrate dev|reset`, `db push|seed|execute` and `studio` on any non-local host; the one exception is `npm run db:seed:demo`, which fills an empty database whose host you type.
- `.github/workflows/cron-tick.yml` calls `/api/cron/tick` every 10 minutes. It needs the repo secrets `APP_URL` and `CRON_SECRET`; without them a run does nothing.
