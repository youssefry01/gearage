# ADR 0033: Orders, atomic Cash on Delivery checkout, cancellation (M6b-1)

Status: accepted (built with the recommended defaults; owner answers in HANDOFF section 16 item 31).

## Context

M6a gave us a priced cart, shipping quotes, promo evaluation and stock operations, but nothing that turns a cart into a
sale. The order must be correct under concurrency (no overselling, no promo overuse, no double orders), must survive
later catalog edits unchanged, and must work per component for bundles (returns, refunds, invoices).

## Decisions

1. **An order is a snapshot.** It copies the buyer's name, email and phone, the delivery address, the zone code, base fee,
   fee paid, waiver flag and estimate, every line's SKU, titles, price, VAT, promo share and cost, and the terms version.
   Links to `User` and `Product` are SET NULL and exist only for lookup. The database enforces it: a trigger refuses any
   update except status, payment status, cancellation time, update time and the account link going to NULL; lines and
   parts cannot change except their product link going NULL; history is append-only; orders cannot be deleted.
2. **Table names.** `customer_order` (ORDER is a reserved word), `order_item`, `order_item_component`,
   `order_status_event`. The shopper-facing **number** is a sequence starting at 100001 with no store name in it
   (branding stays out of data). Orders are fetched by uuid and always scoped by owner.
3. **Every line has parts.** A bundle line stores one `order_item_component` per component, with the line's price, promo
   share and VAT allocated by list value using `allocate` (largest remainder), so the parts sum exactly to the line. A
   physical line has exactly one part, itself. Returns, restocks and invoices iterate parts the same way for both.
   Cost is the part's own unit cost times units (null if unknown); warranty is per part (a bundle line stores 0).
4. **The database re-checks the arithmetic at COMMIT.** CHECKs cover each row (total = subtotal - promo + shipping, waived
   implies fee 0, cancelledAt iff CANCELLED, line and part sums per row). A deferred constraint trigger checks the
   cross-table sums (order = its lines, line = its parts, every line has a part). A bug in order code cannot commit a
   wrong total; `tests/db/order.db.test.ts` attacks each rule.
   3b. **Status machine** (`src/domain/order.ts`): PENDING -> CONFIRMED -> PACKED -> SHIPPED -> DELIVERED; cancel from
   PENDING, CONFIRMED, PACKED; RETURNED from SHIPPED or DELIVERED; CANCELLED and RETURNED are final. The shopper may
   cancel only a PENDING order (default, question 31b); staff arrive in M9.
5. **One transaction does everything:** lock the cart row, read the account's own cart (never client lines), re-price,
   require every line to be exactly as asked, evaluate the promo from the typed code, quote delivery from the
   ADDRESS's governorate with the goods total AFTER the promo, compare with the total the shopper saw, insert the order,
   `decrementStock`, re-read prices under the stock locks, `redeemPromo`, clear the cart. Any failure rolls back all of it.
6. **Lock order (deadlock rule):** cart row -> inventory rows ascending product id -> promo code row. Cancel: order row ->
   inventory rows ascending. The new order row is inserted before the stock work but is invisible until commit, so
   nobody waits on it. A test runs 40 concurrent opposite-order checkouts.
7. **`expectedTotal` instead of a price lock.** The client sends the total it saw; if the server computes anything else
   the order is refused (`total_changed`) and nothing changes. A price that moves is never charged silently. Prices are
   re-read after the stock locks; a price edit committing in the microseconds after that is accepted (the shopper saw and
   agreed to the total).
8. **One generic promo message at checkout too** (`promo_unavailable`), for every reason, including a code that was
   valid in the cart and ran out before the order committed.
9. **Idempotency.** A per-checkout random key, unique per account. A repeat (or ten at once) returns the first order
   (`created: false`); the unique index serializes concurrent attempts.
10. **Cancel** (`cancelOrderByCustomer`): lock the owner's order, check the machine, give units back per part
    (`CANCEL_RESTOCK`, ascending id), release the promo use, release any reservation, record the event. Idempotent;
    another person's id is NOT_FOUND. A part whose product was hard-deleted cannot be restocked (logged; products are
    soft-deleted, so this is not expected).
11. **Only PHYSICAL and BUNDLE lines can be bought** here; gift cards and digital goods refuse (`unsupported_product`)
    until they have their own flow. The account must have a verified email.
12. **Rate limits** (all fail open like the rest of the shop, enforced by a test): `checkout.user` 10 per hour,
    `checkout.ip` 30 per hour (used by the Server Action in M6b-2), `order.cancel.user` 20 per hour.
13. **Not here (M6b-2 and later):** checkout screens, the Server Action, confirmation page and email, order history
    pages, invoice PDF (M8), staff status changes (M9), refunds and returns (M8b), online payments (M7).

## Consequences

- Foreign keys now exist on `promo_redemption.orderId`, `stock_reservation.orderId` and `inventory_adjustment.orderId`
  (RESTRICT). Existing DB tests that made up order ids use `seedOrderPool()` / `poolOrderId()` from `tests/db/helpers.ts`.
- VAT on delivery fees is not stored (`vatTotal` is goods only); the accountant decides (launch blocker 12).
- COD fraud controls (maximum order value, phone confirmation before CONFIRMED) are configuration/process, not code, for now.
