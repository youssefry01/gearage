# ADR 0066: Extras in the PC Builder

Status: accepted (2026-12-31).

## Context

Someone who builds a PC often needs a screen, a keyboard, a mouse or a headset too. Four more rows would make the list half as long again and hide what the builder is for: parts that fit together.

## Decision

1. One closed line under the parts, **Extras**, opens the four rows. Closed, it says how many are chosen and what they cost, so nothing in the total is hidden.
2. A shared link that brings extras opens the line by itself.
3. Extras use the same picker, link, total and cart button as the parts. Up to three of the same screen.
4. **No rule looks at them** and none is ever "still needed". They are a type of their own (`ExtraRole`), so the compatibility rules cannot receive one by mistake.

## Consequences

- Links to builds from before keep working.
- A controller, webcam or mouse pad can join by adding a role and its category.
