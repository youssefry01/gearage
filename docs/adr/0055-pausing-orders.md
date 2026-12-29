# ADR 0055: Pausing orders

Status: accepted (2026-12-29).

## Context

The owner needs to stop orders for a while, for one product (a wrong price, a recall) or for the whole store (a holiday, a problem with deliveries), without hiding products or changing stock.

## Decision

1. **One product:** `product.ordersPaused`, set in the product editor or for many at once in the product list. The `product_availability` view counts a paused product, and every bundle with it, as 0 available. The cart, the checkout, the lists and the stock emails already read that view, so nothing can be forgotten. The view also says that it is paused, and the store shows "Orders paused" instead of "Out of stock".
2. **The whole store:** the `ordering` setting. Browsing and carts stay open. The checkout is closed, every page says so with the owner's own words if there are any, and the order service refuses in case a page was already open.
3. **Orders already placed go on,** and so does paying for them.
4. **Every change is in the audit log,** like all others.

## Consequences

- Stock numbers are not touched, so resuming needs no counting. People who asked for a stock email get it after resuming.
- The low-stock list leaves paused products out: there is nothing to reorder because of a pause.
