# ADR 0058: Cached category and product pages

Status: accepted (2026-12-30). Changes ADR 0016 (listings) and 0017 (product pages), which made both per request.

## Context

Categories and products were made again for every visitor. That took about half a second on the hosted store, against a third for the cached home page, and every visit cost a function and several database queries. Two things kept them out of the cache: filters live in the address, and the reviews showed what belongs to the reader (their own review, their votes).

## Decision

1. **The address without a query is a cached page**, renewed every five minutes when someone visits, and never served when it is older than a day. Production builds make all of them ahead.
2. **With filters, a sort or a page number the same address is answered live.** `src/proxy.ts` sends those requests to a twin under `/live`. Shoppers never see that address, and typing it leads to the real one. Marks added by ads and newsletters (`utm_source` and so on) do not change the page, so those visitors get the cached one.
3. **Reviews are the same for everyone.** Who is reading, their own review and their votes come from `/api/reviews/viewer` after the page has loaded, private and never stored. Nobody signed in: no request.
4. **Changes show at once.** The back office already refreshes the whole store. A review refreshes its product, and an order that takes or returns stock refreshes the products in it and the bundles that contain them.
5. **A cached price or stock number is only a display.** The cart and the checkout read both from the database, under a lock when ordering.

## Consequences

- A listing can show stock that is up to five minutes old. The cart says so before anyone pays.
- Pages under `(store)/c`, `(store)/p` must not read cookies, headers or the query: that would silently make them live again. `tests/e2e/cached-pages.spec.ts` checks it.
- The build reads the catalog, as it already did for the home page.
