# ADR 0045: Invoices and credit notes

Status: accepted (M8b-3, 2026-12-27).

## Decision

- An **invoice** is issued when an order is delivered, a **credit note** when a return is received, in the same
  transaction. An order delivered before this existed gets its documents on first view (idempotent, under the order lock),
  dated the day of that view and carrying the seller details of that day.
- A row stores only number, issue date and seller details. Lines come from the order snapshot and the return items,
  which never change. A trigger refuses UPDATE and DELETE on both tables.
- The invoice is the sale as made. Later credits and recorded refunds are listed beside it with an "as of" date.
- VAT on a credit note is split cumulatively per part, so it reaches the invoiced VAT exactly and never exceeds it.
  The delivery fee carries no VAT figure.
- Numbers are database sequences (`INV-000001`, `CN-000001`). They only rise, but a rolled-back transaction leaves a gap.
- One sheet, English and Arabic labels together, the page language first. Lines are per part, grouped under a bundle.
- No warranty on the document: the catalog's warranty data is illustrative.
- Seller details: StoreSetting `seller`, set with `npm run ops -- seller set <file.json>`.
- **PDF:** the browser's print dialog ("Save as PDF"), with print styles that print the document alone, always light.

## PDF spike

`@react-pdf/renderer` 4.9.2, outside the repo, with the IBM Plex Sans Arabic woff files: Arabic shaping and mixed
right-to-left and Latin text were correct on a four-line sample. Not tested: tables, page breaks, function size on
Vercel. It stays an option for a downloadable or emailed file; it was not added, to keep the dependencies unchanged.

## Not covered

Not an Egyptian tax e-invoice (ETA), and each document says so. No attachment by email. No staff print screen (M9).
An order returned without ever being delivered (refused at the door) has no invoice.
