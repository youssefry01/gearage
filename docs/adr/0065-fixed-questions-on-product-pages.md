# ADR 0065: Fixed questions on product pages

Status: accepted (2026-12-31). Replaces ADR 0061, adds to ADR 0047.

## Context

Shoppers could ask on every product page, and the store's answers stood there with their first name. A store run by a few people has to answer all of them, nearly every page said that nobody had asked yet, and most questions are the same anyway: delivery, payment, returns, warranty.

## Decision

1. The **Questions** tab shows questions and answers the store wrote, in both languages. Nobody can post on a product page; reviews by buyers stay (ADR 0054).
2. They are the same entries as on the questions page, edited in the same place. A tick, **Show on product pages**, puts one on product pages too, so an answer is never written twice.
3. **Gift cards have a topic of their own.** Those questions show on gift cards only, the others on everything else: a code has no delivery fee and cannot be sent back.
4. Without any ticked question there is no tab.
5. Anything else goes to the contact form, where it stays private.
6. The table of customer questions, its emails, its rate limit and its back office page are gone. No question had been asked. The table is dropped after the release that stops reading it, so the version still online never misses it.

## Consequences

- An answer about one product belongs in its description.
