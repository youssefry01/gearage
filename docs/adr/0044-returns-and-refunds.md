# ADR 0044: Returns, refunds and cancelling a paid order

Status: accepted (2026-12-24).
One hand-written migration, `20261226000000_returns_refunds`. No new dependency.

## Decisions

- **A return asks for units of order parts** (`order_item_component`); the order snapshot is never edited.
- **Window:** 14 days for a change of mind, 30 for defective, damaged or wrong item, counted from the DELIVERED event.
- **Bundles:** a change of mind returns whole bundles; a fault may name one part.
- **Money:** the part's paid amount (after promo), cumulative and rounded down, so split returns never add up to more
  than was paid. Delivery fee only when one request returns every unit of the order. The store pays return shipping.
- **States:** REQUESTED -> APPROVED -> RECEIVED, or REJECTED; the shopper can cancel while REQUESTED or APPROVED.
  When every unit is received the order becomes RETURNED.
- **Refunds are sent outside the app** and then recorded (amount, method, reference; no account or card numbers,
  long digit runs are refused). Append-only; the same reference twice is one refund.
- **One rule says what is owed** (`domain/refund.ts`), used by the deletion blocker, the staff command and the order page.
- **A paid PENDING order can be cancelled:** restock, promo released, REFUND_DUE, and `closeOrder`'s email with refund
  wording. The same email now covers a late payment and a sold-out card order.
- **Staff work** in the back office (ADR 0046); `npm run ops` does the same from a terminal.
- **Locks:** order row, then inventory (ascending product id), as in ADR 0033.

## Added during the build

- Defective and damaged units are not restocked by default (`--restock` overrides).
- New payment status REFUNDED: a cancelled or returned order whose collected money has all gone back.
- No automatic email for a double charge; the refund email goes when it is recorded.

## Limits

- A partial return does not claw back free delivery or a promo minimum.
- Quantity limits are enforced in the service under the order lock, not by a database constraint.
