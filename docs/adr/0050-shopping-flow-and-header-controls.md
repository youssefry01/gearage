# ADR 0050: Header controls and the way into the cart

Status: accepted (2026-12-28).

## Decision

1. **Language is a link to the other language**, in its own script ("العربية", "English"), with a globe. With two languages a menu would only add a click, and flags stand for countries, not languages. It stays a real link, so search engines and "open in new tab" work, and the choice is remembered. The first visit still follows the browser's language (ADR 0006).
2. **Theme is one icon button with a menu**: light, dark, system. It is set once and rarely touched, so it no longer takes three labelled buttons and the brand colour. The icon is chosen in CSS from `data-theme`, which is set before the first paint.
3. **On phones both sit in the menu drawer**, where there is room for the full choice.
4. **Every product card can add to the cart.** One unit, without leaving the list. The card's link still covers the rest of the card.
5. **A small panel confirms what was added** and offers the cart and checkout. It is not a dialog: it never takes the focus or blocks the page, so several parts can be added in a row. It leaves after eight seconds, but not while someone points at it or is inside it, and it closes with Escape. The button that added the product announces it.
6. **On phones a buy bar shows price and button** whenever the real button is off the screen. It gives way to the compare tray and leaves at the footer.

## Consequences

- Cards have three controls besides their link (save, add, compare). Tab order follows the card from top to bottom.
