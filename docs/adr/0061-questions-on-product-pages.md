# ADR 0061: Questions on product pages

Status: replaced by [ADR 0065](0065-fixed-questions-on-product-pages.md) (2026-12-31).

## Context

Shoppers ask before they buy: does it fit, which region, how do I redeem it. Answers sent by email help one person. Reviews are written only by people who received the product (ADR 0054), so a new product has nothing to read.

## Decision

1. A tab on every product page shows questions with the store's answers, the newest answer first, at most 20.
2. **A question appears only together with its answer.** Nobody can put words on the store's pages alone, and there is no list of unanswered questions to look bad.
3. Asking needs an account with a proved email. One person can have five questions waiting. The page shows the first name and an initial.
4. Only staff answer, in the back office under **Product questions**. The asker gets the answer by email once.
5. The list comes from the shared cache (ADR 0058) and is renewed when an answer is published, changed or hidden.
6. Questions about an order belong to the contact form: the box says so.

## Consequences

- Questions are shown in the language they were asked in, on the page in every language.
- Deleting an account deletes its questions, like its reviews.
