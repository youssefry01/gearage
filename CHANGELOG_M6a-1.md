# M6a-1 changelog (shipping zones, plus issue 124)

M6a was split with your approval: M6a-1 shipping (this delivery), M6a-2 cart, M6a-3 promo engine.
No new dependencies and no new env vars (`package.json` and the lockfile are unchanged; the `effect` override from your
last message is recorded in HANDOFF issue 132). **One migration, hand-written (the Prisma schema engine cannot be
downloaded in my sandbox): `20261126000000_shipping_zones`. Please run the drift check below.**

- **Shipping zones** (ADR 0030): tables `shipping_zone` and `shipping_zone_governorate` (a governorate is in at most one
  zone: its code is the primary key). Flat fee per zone in piastres, delivery estimate in working days, CHECK
  constraints on all of it.
- **Quote**: pure `quoteShipping` (free at exactly the threshold, no free shipping when the setting is missing, unknown
  code and "no active zone" are distinct answers) and `quoteShippingFor` (reads the zone and the StoreSetting
  `shipping`; a database error throws instead of defaulting a fee). `findUncoveredGovernorates` for the admin later.
- **Seed**: six zones, 27 links and the free-shipping threshold (5,000 EGP, illustrative), idempotent.
- **Fixed**: the seed said `faiyum`, the address book `fayoum`; the seed list is now derived from the address book's.
- **Issue 124**: the catalog filter rail and the product gallery use `--header-sticky-h` (1rem below the real header)
  instead of the fixed `lg:top-24`; new e2e `tests/e2e/sticky.spec.ts` (EN and AR, 1024/1280/1440px).
- Docs: ADR 0030, SEEDING.md, HANDOFF (section 11i, items 126 to 134, owner items 24 to 26), manual tests section 20,
  `docs/MANUAL_TEST_BACKLOG.md`.
- Not built on purpose: any UI for shipping (the cart in M6a-2 shows an estimate), the admin editor (M11).

The commands are in the delivery message.
