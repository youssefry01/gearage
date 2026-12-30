# ADR 0060: Adding a language

Status: accepted (2026-12-30).

## Context

The store speaks English and Arabic. The interface could take a third language since ADR 0006, but about 170 places in the code still chose between English and Arabic by hand, and two database checks allowed only those two. A third language would have shown empty titles in some places and refused orders in others.

## Decision

1. `src/i18n/locales.ts` is the only list of languages. Validation, pages, `hreflang`, the sitemap, the switcher and emails all read it.
2. Texts of the store's owner (titles, descriptions, settings) are shown only through `src/i18n/text.ts`: `textIn` and `firstIn` for objects, `columnIn` for database rows, `joinIn` for lists, `intlTag` for numbers and dates. A text without a translation shows in English. A test fails when code compares the language with `"ar"` again.
3. The database checks that a language looks like one, not which one it is.
4. **The owner's texts stay in pairs of columns** (`titleEn`, `titleAr`). A translations table would touch every query, the search documents and every form, for a language nobody has asked for yet.

## Steps for a new language

1. Add it to `locales` in `src/i18n/locales.ts`, with its Open Graph name there and its number format in `src/i18n/text.ts` when it needs a region.
2. Copy `messages/en.json` to `messages/<language>.json` and translate it. A test checks that no key or placeholder is missing.
3. Add its three lines to `src/lib/error-copy.ts`; the type checker asks for them.
4. Run the tests and look at the pages in the new language. A script other than Latin or Arabic also needs a font.

Products, categories, legal texts and settings then show in English. To translate those too, a translations table with one row per text and language comes first, read inside `textIn`/`columnIn`'s callers, with fields for it in the back office.

## Consequences

- Tried with a third language on 2026-12-30: every page opened, with English content and no gaps. The trial was removed again.
- Invoices always carry Arabic next to the reader's language.
- Reviews are marked as Arabic or English by their letters; other languages count as English.
