# ADR 0057: Counting visits

Status: accepted (2026-12-29). Extends ADR 0023 (product views).

## Context

The owner wants to see how many people visit, where they come from and what they look at. The hosting company's statistics need switching on, count only visitors who agreed to statistics, and are read somewhere else.

## Decision

1. **Plain numbers per UTC day** in one table: people by source, and page views by page. No row belongs to a person.
2. **No cookie and nothing on the device.** A person counts once a day. As for product views, a keyed hash of address and browser recognizes them within that day. The key changes every day, and the hash is only the key of a short-lived counter.
3. **Only the store's own pages are named.** Anything else is "other", so nobody can fill the table. Account and checkout pages count as one page each: which order someone opened is not recorded.
4. **Of the site before, only its name** is sent, never the address of the page on it.
5. **Robots and administrators are left out.**
6. The page also lists searches that found nothing, which the store already counted.
7. The privacy text says that visits are counted this way.

## Consequences

- People behind one address with the same browser count as one, and one person with two devices counts as two. The numbers show a trend; they are not exact.
- Days start at midnight UTC, two or three hours after midnight in Cairo.
- Numbers are deleted after 400 days.
