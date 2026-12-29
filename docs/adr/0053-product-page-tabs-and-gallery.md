# ADR 0053: Product page in tabs, with a gallery

Status: accepted (2026-12-29). Extends ADR 0052.

## Context

Descriptions grew from a few lines to feature sheets several screens long. Below them, specifications and reviews were hard to find. Products had one picture although more were available, and the large view opened with a button that covered the photo.

## Decision

1. **Description, Specifications and Reviews are tabs**; a bundle has one more for its parts. Nobody lands on an empty tab: without a description the page starts with the specifications.
2. **All parts are in the document**, only hidden, so search engines read them and nothing loads later. `#reviews` in an address or a link opens that tab.
3. **Product rows below stay open.** They help only when they are seen: on one page tabs would have shown 2 products instead of 10.
4. **The picture itself opens the large view.** Both use the same row (native scroll snapping on touch, pulled with a mouse) and the same strip. The row goes round without an end, like the slider on the home page: the strip and the counter say which picture it is, and a finger that swipes back on the first one no longer leaves the page. A turn takes 0.6 seconds, so the eye can follow it. The page follows when the large view closes.
5. **Scenes and studio pictures sit differently.** A scene without a white edge fills its frame (`product_image.fillsFrame`, found by looking at the file's border when it is added; staff can change it); everything else keeps space around it.
6. **Descriptions are plain text** with three rules (`src/domain/text-blocks`): an empty line starts a paragraph, `- ` a list item, `# ` a small heading. No markup, so nothing has to be cleaned.
7. **Picture-and-text showcase blocks join** into one sheet when they follow each other.

## Consequences

- The words of descriptions and sheets are written for this store in both languages. A test compares their numbers with the specifications and with each other.
- Without JavaScript only the first tab can be read.
