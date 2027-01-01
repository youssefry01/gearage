# ADR 0047: Versioned legal texts and staff-edited content

Status: accepted (2026-12-28). Extended by [ADR 0065](0065-fixed-questions-on-product-pages.md): the questions also stand on product pages.

## Decision

1. **Six documents, each a list of versions**: terms, privacy, cookies, returns, shipping, warranty. A version has both languages, a date from which it applies, what changed, who published it and a hash of its text.
2. **A published version never changes.** The database refuses an update or a delete. A correction is a new version.
3. **Drafts until published.** The store comes with written drafts. Each page shows the draft with a clear note until staff publish a first version, which should follow a legal review.
4. **Every new version of the terms or the privacy policy needs a new agreement**, however small the change. (The first plan asked only after important changes; the owner decided otherwise.) People who joined later agreed at registration.
   - A notice shows on every store page. The account area asks before it opens, and the services refuse changes until then.
   - Checkout has its own tick box, which records the same agreement.
   - Orders, returns, the data export and deletion stay open, so nobody is locked out of their rights.
5. **Important changes are announced.** Staff can mark a version so that every account gets an email and at least 14 days before it applies. The emails go out a few hundred a day because of the free plan's limit.
6. **Proof.** Each agreement stores the person, the version, the time, where it happened and the hash of the text.
7. **A small Markdown** (headings, lists, bold, links) parsed into data and rendered as elements. Typed HTML stays text.
8. **Contact, newsletter, questions and branches** are plain tables. The newsletter needs a confirmation from the mailbox. Contact messages are kept two years after they are closed. Both are part of the data export and of account deletion.
9. **The map** comes from OpenStreetMap and loads only when the visitor asks, because its server then sees their address.

## Consequences

- Pages are cached; publishing rebuilds them. A version scheduled for later appears within the hour.
- Which language prevails is a legal question and is still open.
