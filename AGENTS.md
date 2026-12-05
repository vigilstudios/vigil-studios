<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Vigil Studios

- For cross-repository status and priorities, start with `vigil-leadgen/docs/VIGIL.md` in the sibling checkout. For commercial authority use `docs/business/PACKAGES.md` and the database catalog.
- `app/(vigil)` owns checkout, Dashboard and staff tools. `app/(site)` owns marketing. Use `docs/dashboard-v1/ARCHITECTURE.md` for system boundaries and the relevant `docs/launch/` record for release detail. The V1 handoff and implementation log are historical.
- Authorization is RLS plus `lib/vigil/auth/session.ts`. Provider IDs live in `provider_links`. Prices, plans and entitlements are database rows. Verify schema changes against disposable PostgreSQL with `npm run db:validate`. Deployment, hosted data changes and commercial changes require owner approval.
