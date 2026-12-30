# ADR 0058: A shared cache for what the catalog pages read

Status: accepted (2026-12-30). Refines ADR 0016 (listings) and 0017 (product pages).

## Context

Categories and products are made per visit, because filters and the order of the reviews live in the address. On the hosted store most of that time was spent on the database: about half a second for a warm one, and several seconds for the first visitor after a quiet hour.

Keeping whole pages was tried first, with a hidden twin for addresses with a query. It had to be taken back within the hour: when a page number was pressed before the browser had preloaded it, the router asked for parts of the cached page under the address with the query, and the list stayed empty.

## Decision

1. **The pages stay per visit. What they read is kept** in the framework's data cache, shared by all server instances (`src/server/cache/shared.ts`): the category tree, specification definitions, settings, product pages, the first review pages, and listings without filters in every order. There are too many combinations of filters to keep, so those ask the database.
2. **Five minutes, then renewed in the background.** A change by staff drops everything at once. An order or a review drops only the products it touches.
3. **Reviews are the same for everyone.** Who is reading, their own review and their votes come from `/api/reviews/viewer` after the page has loaded, private and never stored. Nobody signed in: no request.
4. **Nothing personal and no decision about money** comes from this cache. The cart and the checkout read prices and stock from the database, under a lock when ordering.
5. **Made-up addresses cannot fill it:** "no such product" is not kept, and only the first 20 pages of a list are.
6. **Each release starts with an empty cache**, since a new version may expect values of another shape. Values travel as JSON; a database test checks that they survive it.

## Consequences

- A page can show stock that is five minutes old, longer on a page nobody visited for a while. The cart says so before anyone pays.
- A change made directly in the database shows only when the time is over.
- Next.js renews an old value only after a page that worked, never after a 404. A category the cache does not know is therefore looked up in the database before the page says it does not exist, at most once a minute.
