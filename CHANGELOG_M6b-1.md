# M6b-1: orders core (no UI)

M6b was split: this delivery is the order core, M6b-2 adds the checkout screens, confirmation email and order history.

## Added

- Migration `20261201000000_orders` (hand-written): `customer_order`, `order_item`, `order_item_component`, `order_status_event`; enums; the foreign keys on `promo_redemption.orderId`, `stock_reservation.orderId`, `inventory_adjustment.orderId`; CHECKs; a deferred totals trigger; snapshot-immutability guards; order numbers from 100001.
- `src/domain/order.ts` (status machine, snapshot builder with per-component allocation of price, promo and VAT), `src/domain/legal.ts`.
- `order.repository.ts`, `order.service.ts`: `placeCodOrder` (one transaction: cart lock, fresh pricing, promo under lock, delivery from the discounted goods total, stock, cart clear, idempotency key, `expectedTotal`), `cancelOrderByCustomer`, `listMyOrders`, `getMyOrder`.
- Rate-limit policies `checkout.user`, `checkout.ip`, `order.cancel.user`.
- ADR 0033, HANDOFF sections 1, 11l, 16 (item 31), manual tests section 23.

## Changed

- DB tests that invented order ids use `seedOrderPool()` / `poolOrderId()`.

## Tests

- 17 unit tests, 30 DB tests (concurrency included). Totals: 927 unit, test:db 560. e2e unchanged (expect 1044).
