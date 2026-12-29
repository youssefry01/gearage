# ADR 0011: Dependency pinning and security overrides

Status: Accepted (2026-10-09)
Decision: All runtime and tooling dependencies are pinned to exact versions (verified against the npm registry on 2026-10-09). Dependabot proposes grouped minor and patch updates every month.
Deliberate pins below "latest":

- `typescript` 6.0.3, not 7.0.x: `typescript-eslint` 8.x declares support for TypeScript below 6.1. Revisit when typescript-eslint supports 7.
- `prisma`, `@prisma/client` and `@prisma/adapter-pg` stay on 7.x and move together. Move to 8.x when it is stable.
- `@types/node` 22.x to match the Node 22 runtime (`engines.node`).
  Overrides: `mysql2`, `deepmerge-ts` and `effect` are forced to versions without the advisories that `npm audit` reported in transitive dependencies of the Prisma CLI (we never use MySQL; the CLI bundles the driver). Remove the overrides once Prisma ships patched ranges.
  Policy: `npm audit --omit=dev --audit-level=high` is a blocking CI step.
