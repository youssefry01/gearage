# ADR 0052: A neutral, smaller and calmer interface

Status: accepted (2026-12-29). Changes ADR 0050 (cart button, header) and the color roles of the first design.

## Context

At 1920 x 1080 the store looked zoomed in: a 72 px headline, one product photo filling the screen, 48 px section titles. Orange, the brand color, was on every button, link, icon and star, so it no longer pointed at anything. Buttons were flat boxes. A product without reviews showed a small form alone at the left edge.

## Decision

1. **The interface is black, white and grey.** `primary` is the inverse of the page (white on dark, ink on light). Links, focus rings and controls are neutral too.
2. **Orange belongs to the brand:** the logo, the number on the cart and the running slide. A discount is a black tag on the white picture tile, and a green one beside the price. It has its own token (`brand`); nothing else may use it. Rating stars have their own amber token.
3. **A smaller scale.** Headlines stop at 3.25rem, page titles at 2.125rem, sections use a new `section` size, and the page is at most 84rem wide. From 64rem with a mouse the root size is 15 px. With touch it stays 16 px, so every target keeps its 44 px; with a mouse they are about 41 px.
4. **Buttons are pills** with one solid button per view and quiet tones for the rest. Status labels are tones as well, never outlines.
5. **The home page opens with a slider** of up to four slides, built on native scroll snapping without a library. It follows the WAI-ARIA carousel pattern: a pause button, no movement on hover, on focus or with reduced motion, and only the current slide can be reached with the keyboard. It is swiped on touch and pulled with a mouse; a pull never presses the button it started on. It has no end: at rest the slides trade places with CSS `order`, so there is always one on both sides. Copies of slides were not used, because they double headings, links and pictures.
6. **The cart opens on hover** with a mouse as a preview with a link to the cart and the checkout, where quantities can be changed and lines removed. It stays open while someone types. The icon stays a plain link, so touch and keyboard users lose nothing.
7. **Brands show their mark** when Simple Icons has it (CC0), drawn in the text color, and their initial otherwise. The name is always there.
8. **Pictures sit on white tiles** in both themes, because makers photograph on white. The drawn placeholders are now quiet grey lines on white too.
9. **One quantity control** (`components/ui/quantity-stepper`) on cards, the product page, the cart and the preview: minus, a field, plus. Typing is allowed because it is quicker for larger amounts; what is over the limit becomes the limit, with a note. In a cart, quick presses are saved once, and a later press is never overwritten by the answer to an earlier one.
10. **Sections** (`components/ui/section-panel`). Product rows take turns: open on the page, then on a flat, slightly different surface, so neighbours differ without lines or shadows. On a product page the description and the specifications are open, because their tables already have lines; the reviews are on the flat surface and the rows below take turns again. On phones the surface runs from edge to edge, so it costs no width. Boxes with an edge and a shadow were tried and looked heavy.
11. **Nothing to show looks the same everywhere:** one centred icon, sentence and button (`components/ui/empty-state`).

## Consequences

- New colors go through `src/design/tokens.ts`; `npm run contrast` checks each pair in both themes.
- Drawings have a version in their file name, because browsers keep files for a year. A hosted store gets new ones with `npm run hosting -- pictures drawings`.
- A brand can ask for its mark to be removed: delete its line in `src/config/brand-logos.ts` and the initial takes over.
