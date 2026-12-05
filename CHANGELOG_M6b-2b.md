# M6b-2b changelog (order history, order page, cancel)

One migration (`20261204000000_order_tracking`, hand-written; run `npx prisma migrate dev` then the drift check). No new
dependencies; `package.json` and the lockfile are unchanged.

- **`/[locale]/account/orders`**: the person's orders, newest first, ten to a page (`?page=N`), each card one link with
  number, date, status, item summary and total; empty state; a page past the end goes to the last page.
- **`/[locale]/account/orders/[orderId]`**: status, placed date, status timeline, tracking when present, items (a bundle
  with its parts), totals, delivery address and ETA, payment. Owner-only (404 otherwise), noindex.
- **Cancel** for PENDING orders: inline confirmation with the safe choice focused, the `order.cancel.user` limit, a calm
  message when the order has just moved on.
- **Orders** in the account menus; **My orders** on the confirmation page.
- **Order tracking columns** (`trackingCarrier`, `trackingNumber`) and the updated snapshot guard.
- **Service:** `listMyOrders` is now numbered pages (`{ orders, total, page, pages }`); the line titles feed the list.
- **Shared:** `PageLinks` (the catalog's numbered pagination, now also used by the order list).
- **Tests:** unit +12 (`order-view`), DB +5 (tracking guard, numbered pages, e2e helpers), e2e +8 specs and +48 matrix
  entries (list and order page in both languages, 10 viewports, light and dark); e2e restock/advance/clone helpers.
- **Docs:** ADR 0035, HANDOFF section 11n and item 33, manual tests section 25.
