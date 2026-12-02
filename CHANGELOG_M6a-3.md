# M6a-3: the promo engine

Promo codes (ADR 0032): percent (basis points, optional cap) and fixed, one code per order, bundles excluded from percent codes, gift cards and digital goods never discounted, optional category restriction, UTC dates, global and per-person limits read at apply and COUNTED at order creation (M6b). One generic failure for every reason (no enumeration). The discounted total now feeds the free-shipping threshold.

New: `prisma/schema/promo.prisma`, migration `20261129000000_promo_codes` (**hand-written: run the drift check**), `src/domain/promo.ts`, `promo.repository.ts`, `promo.service.ts` (`checkPromo`, `redeemPromo`, `releasePromo`), the promo box in the cart summary (`promo-box.tsx`, `promo-store.ts`, device-only `cart.promo`), `cart.promo.ip` and `cart.promo.user` rate limits (fail open), seeded sample codes, ADR 0032, manual tests section 22.

Changed: `CartTotals` gained `subtotal` and `promoDiscount` (`goodsTotal` is after the code); `CartView` gained `promo`; `CartProduct` gained `categoryPath`; `GET /api/cart` accepts `promo`; two new cart states in the a11y and responsive matrices.

Tests: 37 new unit (34 in `domain/promo.test.ts`, 3 for `withPromoDiscount`), 33 new DB (30 in `tests/db/promo.db.test.ts`, 3 promo seed tests), 62 new e2e (14 in `promo.spec.ts`, 48 matrix entries). Expected: unit 910, test:db 530, e2e 1044.

Fixed after the owner's first full run (no new test count): the responsive and axe matrices now wait for the filled cart's content before measuring (`waitForPageContent`); product-title links in cart lines are 44px targets, the "Sign in" hint link is an `inline-link`, and the promo input no longer widens the summary on 320px and 360px screens. Expected counts unchanged: unit 910, test:db 530, e2e 1044.
