# ADR 0067: Order pages that update by themselves

Status: accepted (2027-01-01).

## Context

A customer waiting for a parcel and staff waiting for orders both keep a page open. Until now it showed what was true when it was opened. A WebSocket would push changes, but it needs a service that stays connected to everybody, which the free hosting does not offer, for news that arrives a few times a day.

## Decision

1. The back office overview, the lists of orders and returns, and a customer's order on its way **ask twice a minute whether anything changed**. The answer is one short text (`stamp`) from a small query.
2. Only when it differs is the page read again, by the server as always. Nothing is calculated in the browser, and money and stock keep being decided on the server.
3. **The page never moves under somebody's hand:** it waits for three quiet seconds, closed windows and no selected rows (`domain/live.ts`).
4. It asks only while the tab is visible, and rests after half an hour without use. Coming back asks at once.
5. A **Live** button pauses it, and a screen reader hears what changed. Pages that change by themselves must offer that (WCAG 2.2.2).
6. A failed question changes nothing. An order's address answers its owner only, the other one staff only.

## Consequences

- News is up to half a minute late.
- Product pages, the cart and checkout stay as they are: they read fresh data when it matters.
- If the store grows to need news within a second, the same button and the same `stamp` can sit on top of a push service.
