# ADR 0054: Reviews come from customers who received the product

Status: accepted (2026-12-29). Replaces decision 4 of ADR 0039.

## Context

Anyone with a verified email could review any product, and a badge said who had bought it. That kept a new store from looking empty, but a rating counts every review, so people who never held the product could move it.

## Decision

1. **A first review needs a delivered order** with the product in it, by itself or as a part of a bundle. The service asks the orders at the moment of writing; nothing is stored.
2. **Whoever wrote a review keeps it.** Editing and deleting stay possible after a return, and only the "Verified purchase" mark goes. Reviews written before this rule stay too, without the mark.
3. **The page says so instead of showing a form** that would be refused: who writes reviews, and when the reader can.
4. **Helpful votes stay open** to every account with a verified email.

## Consequences

- New products wait longer for their first review. An honest empty state was chosen over a rating that says little.
- A test account needs a delivered order before it can review.
