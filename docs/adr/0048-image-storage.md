# ADR 0048: Product pictures in hosted storage

Status: accepted (2026-12-28).

## Context

Uploads were written to the local disk. The planned host (Vercel) has a read-only one.

## Decision

1. **Two providers behind one interface**: `local` for development, `supabase` for hosting, over its plain HTTP interface (no SDK). The bucket can be read by anyone and written only with the server's key.
2. **An upload is re-encoded**, never stored as sent: its type is read from its bytes, it is resized to at most 2000 pixels and saved as WebP without metadata. SVG is refused.
3. **The file name is a hash of the content**, so a picture can be cached for a year and an upload repeated by mistake costs nothing.
4. **Production refuses to start** on a read-only disk or with half of the settings.
5. **`npm run db:seed:demo -- <host>`** fills an empty hosted database with the sample catalog. It refuses a host other than the one typed, and any database that already has users, products or orders. It is the only exception to the rule that seeding is local.
