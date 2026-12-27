# M8b-3 changelog (invoices and credit notes)

**One migration**, hand-written: `20261227000000_invoices`. No new dependencies; `package.json` and the lockfile are
unchanged. No new environment variables. Rules: ADR 0045.

- Bilingual invoice at `/account/orders/[orderId]/invoice`, credit note at `.../credit-note/[returnNumber]`, owner only.
  "Print or save as PDF" through the browser.
- Issued at delivery and on each received return; immutable in the database.
- A "Documents" box on the delivered order's page. Documents are listed in the data export.
- `npm run ops -- seller show | seller set <file.json>`.
- Print styles: a page with a document prints it alone, in light colours (`src/design/css.ts`, `globals.css`).

## Verified in the sandbox (Linux, Node 22)

- Gates (typecheck, lint, format, tokens, contrast, brand, i18n review, seed docs); unit 1129; test:db 722.
- `npm audit --omit=dev`: 0 vulnerabilities. Build with no `.env` and normal build pass.
- e2e on a production build: 1487 of 1487, 1 worker, run in batches by spec file, no failures or flaky tests.
- Arabic PDF of a seven-part bundle from Chromium: one A4 page, checked by eye; phone width checked at 360px.

## Not verified

The migration drift check (no Prisma engine here), Windows, CI, a real printer, other browsers' print dialogs, real
devices, and the Arabic wording by a native reader. No Paymob payment was run.
