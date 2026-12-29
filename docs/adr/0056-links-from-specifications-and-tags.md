# ADR 0056: Links from specifications and tags

Status: accepted (2026-12-29). Extends ADR 0016.

## Context

Product pages showed two or three tags that did nothing. More tags by hand would mean upkeep for every product, and product names as tags would only lead back to the same product.

## Decision

1. **Key specifications are links by themselves:** up to five filterable ones ("Socket AM5"), then up to four tags, each to the category filtered by exactly that. It is the category the specifications belong to: all graphics cards, not only one brand of them.
2. **Only links that lead somewhere.** The counts of the category page decide; what no other product has is not shown. A tag that is rare in the own category opens the department instead.
3. **Nothing twice, nothing internal.** A tag that a specification already says is left out, and so is "Featured", which only arranges the home page.
4. **Not for search engines.** Filtered lists stay `noindex`, and the links are `nofollow`.

## Consequences

- A new product has useful links as soon as its specifications are filled in.
- The counts are kept for five minutes per server, so a link can be a little late after a change by the shop itself; a change in the back office clears them.
