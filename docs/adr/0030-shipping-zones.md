# ADR 0030: Shipping zones and the delivery quote (M6a-1)

Status: accepted (owner approved all defaults on 2026-11-26; HANDOFF section 16, item 25).
Related: [0008](0008-stock-and-reservations.md), [0029](0029-address-book.md).

## Context

Delivery cost and time depend on where the parcel goes. The address book (ADR 0029) stores a governorate CODE; the cart
(M6a-2) shows an estimate before sign-in; checkout (M6b) must price the order and copy the figure into the order. The
fees, times and threshold are not known yet (launch blocker 2), so nothing here may present them as a promise.

## Decisions

1. **Zones are tables, governorates stay static data.** `shipping_zone` holds the rates; `shipping_zone_governorate` links
   a governorate code to a zone. The code is the link table's PRIMARY KEY, so a governorate can be in at most one zone
   and the database refuses a second (tested). The 27 codes are the address book's (`egypt-governorates.ts`), one
   source of truth: the seed derives its list from it. (This fixed a drift: the seed said `faiyum`, the address book
   `fayoum`; a Fayoum address would have had no fee.)
2. **Flat fee per zone, in piastres, plus an estimate in WORKING days** (min and max, CHECK: min >= 1, max >= min,
   max <= 60). No calendar date: holidays and courier cut-offs are not modelled, and a date would be a promise. The UI
   says "N to M working days" and only once the owner confirms the numbers.
3. **Free shipping: one store-wide threshold** in StoreSetting `shipping` (`freeShippingThreshold`, piastres). Missing or
   invalid means NO free shipping (the safe direction: nobody is promised a waiver). A zone with fee 0 is simply free
   and is not reported as "waived".
4. **What the threshold is compared with: the goods total after item-level discounts, before delivery.** A promo code
   that lowers the goods below the threshold removes the waiver; M6a-3 passes the discounted figure. The comparison is
   `>=`, so a total exactly at the threshold ships free (tested at threshold and threshold minus one piastre).
5. **A fee never silently defaults.** `getShippingSettings` falls back (a display-style setting), but
   `quoteShippingFor` lets a database error THROW: the cart and checkout show "we could not calculate delivery" and do
   not continue. An unknown code is refused without a query; a real governorate with no ACTIVE zone is `no_zone`
   ("we cannot deliver there yet"), which is how the owner can stop shipping to a region.
6. **No cache.** The tables are tiny and one indexed read answers a quote. A cache would make a fee change appear late
   at checkout, which is worse than one cheap query.
7. **Seed:** six zones and the setting, idempotent like the rest (a matching row is not rewritten; links are created or
   moved, never deleted, so a re-run cannot undo a later admin edit). Values are ILLUSTRATIVE and labelled so in
   `prisma/seed/data/shipping-zones.ts`.
8. **Coverage is checked, not assumed:** `uncoveredGovernorates` (pure) and `findUncoveredGovernorates` (service); a
   unit test and a seeded-database test prove all 27 are covered. The admin (M11) will show it.

## Consequences

- The claims test (`src/i18n/claims.test.ts`) and the neutral top bar, tagline and product delivery line STAY until the
  owner confirms real zones, fees and times. M6a-2 may show a fee on the cart only for a chosen governorate, labelled as
  an estimate with the demo notice while `CATALOG_DEMO_NOTICE` is on.
- Orders (M6b) copy the zone code, fee, waiver flag and estimate into the order; nothing references a zone later.
- Changing a zone's fee never changes a past order (snapshot) and changes every cart immediately (no cache).
