# Handoff prompt for GPT‑6.1 Sol

Continue Vigil Lead Hub, workspace branding, native Products and Commerce Pro. Finish the remaining architecture, integrations and functionality while preserving the completed design direction. The user deliberately limited the preceding session to finishing designs; backend changes written earlier are unfinished work, not an approved production release. Inspect and improve that work rather than assuming it is complete.

## Workspace and source of truth

Use this existing checkout:
`/Users/belierjavier/.codex/worktrees/vigil-lead-hub-redesign`

Branch: `codex/lead-hub-products-branding`, based on local `origin/main` at `b02f71f`. The work is uncommitted. Inspect `git status`, preserve all work, and do not reset it. Other Vigil worktrees contain unrelated unfinished work; do not modify them. Do not create a new chat or worktree just to resume.

Read `AGENTS.md`, `docs/dashboard-v1/HANDOFF-CONTEXT.md`, `ARCHITECTURE.md`, `IMPLEMENTATION_LOG.md`, and `docs/launch/lead-products/{SOURCE_MAP,DESIGN_REVIEW}.md`. Follow the user's Context7 instructions for current framework/provider documentation: resolve the official library with `npx ctx7@latest library`, then use its returned ID with `docs`; no more than three commands per question, no secrets in queries. Read installed Next.js documentation required by AGENTS. Do not silently substitute remembered API behavior if documentation retrieval fails.

Original full implementation request:
`/Users/belierjavier/.codex/attachments/ca91b9e6-a604-4cd7-88a8-b1a4a595ca92/Pasted text.txt`

Products design brief:
`/Users/belierjavier/.codex/attachments/25d98bfb-587e-4e2c-8d36-f95a6656a972/Pasted text.txt`

Commercial reference:
`/Users/belierjavier/Documents/ChatGPT/Vigil Ads/vigil-automotive`
Read `SCENE-2.md`, `SPOTLIGHT-PRODUCTS-CONCEPT.md`, and `src/capture/{ExpressiveHub.tsx,expressive.css,Capture.tsx,capture.css}`. Its contacts/counts/portraits are fictional and must never seed production.

## Preserve these design decisions

- Every dashboard tab uses `DashboardHeading` (or `PageHeader`, which delegates to it): 25px desktop / 23px mobile title, small brand-colored dot, 12px subtitle, compact controls alongside, top of content. Do not reintroduce tall hero cards or eyebrow/workflow strips above real content. The observed header is 53px on desktop and about 51px on mobile for one-line subtitles.
- This covers Overview (live/prelaunch/prospect), Lead Hub/detail, Content Hub, Products, Bookings/access wall, Files, Requests, Domain, Subscription, Settings/calendar, Website Preview, Design Review and shared gated pages.
- Warm light canvas, neutral readable text/surfaces, violet default emphasis, teal success, amber attention. Preserve personal light/dark mode and workspace-scoped tokens. Brand colors do not replace semantic state colors.
- Lead Hub's dominant inquiry table, recent activity rail, product Spotlight, compact tabs, preserved existing controls. Mobile places the inbox before secondary cards. Use initials when no authorized contact photo exists. “Unread” is not “awaiting reply.”
- Products directly below Bookings. Preserve lifecycle-based Website Preview navigation.
- Native catalog supports responsive table/cards, search/status/category/sort/pagination. Reuse the existing catalog editor's save/discard/publish and conflict workflows.
- Commerce screens are designed **only in the local preview**, not connected production features: `scripts/lead-hub-preview/commerce-design.{tsx,css}`. It covers Overview, Catalog, Inventory, Collections, product detail/editor, stock health, activity, sticky save/discard and Synced/Syncing/Sync Failed/Reconnect Required states. Extract and wire this presentation into real capability-aware components; do not copy fixture data or expose pretend successful operations.
- Preview: `node scripts/preview-lead-hub.mjs`, port 4187. Lead Hub `/`; native catalog `/dashboard/products`; Commerce `/dashboard/products?design=commerce&panel=overview` (also `catalog`, `inventory`, `collections`, `detail`). The preview uses fictional data/local UI state. It is not an authenticated end-to-end test and its links are not proof of production route behavior.
- Evidence screenshots live in `docs/launch/lead-products/evidence/`.

## Existing implementation to audit and finish

### 1. Native Products ownership and storefront compatibility

`lib/vigil/products/{contract,access,service,inquiries}.ts`, `actions/products.ts`, and new `/dashboard/products` routes exist. Data remains in `website_content_collections` draft/published JSON. Stable collection/record IDs, slugs, order, media, publication revisions and storefront references must remain unchanged. No destructive copy/backfill is necessary by default.

Content Hub product editing is filtered out and its server action rejects product writes. Legacy product-specific Content Hub URLs redirect to Products. The Lab retains placement configuration and links to Products. Validate every actual path, including direct routes, imports/exports, shared product collections referenced across sections/pages, Express/Professional renderers, delivery and published URLs. Preserve editorial tools.

The provider-neutral contract is currently a thin declaration; the native catalog still consumes content records directly. Complete a useful provider adapter/query/write boundary without duplicating the source of truth. Preserve CAS conflicts, drafts, required fields, media ownership, featured order, archive/trash and validation. Confirm priceLabel editing is appropriate for every adapter. Verify permission-aware creation and empty/no-collection states actually lead somewhere useful. Validate staff permissions across UI, server action and SQL rather than relying on UI flags.

### 2. Package entitlements and migrations

New migrations exist locally, **not deployed**:
- `20261115000069_products_workspace_brand.sql`: workspace branding table/RLS, product capability/plan rows, private legacy access ledger, website-specific entitlement RPC, content/media policy and guard extensions.
- `20261115000070_product_inquiries.sql`: service-only linked capture wrapper, trusted snapshot metadata, count RPC/index, realtime publication extension.
- `20261115000071_product_booking_context.sql`: tenant-scoped product/resource relationship and audited manager RPC.

Review these before rollout. Migration 69 rewrites existing function bodies by matching exact source text and failing if expected guards are absent. Evaluate a safer explicit definition/compatibility approach. Audit all `SECURITY DEFINER` search paths, grants, callers, RLS and service-role boundaries. Ensure idempotency, migration ordering, safe failure and reapplication where relevant. Do not let an absent new table/RPC take down all dashboard routes during a partial rollout.

Required package matrix (website package and subscription are different axes):
| Product-enabled website | Subscription | Standard access |
| --- | --- | --- |
| Express | Basic | No standard Lite; preserve verified legitimate legacy access |
| Express | Care or higher | Products Lite, never Commerce Pro solely due to subscription |
| Professional or Growth website package | Basic | Products Lite |
| Professional or Growth website package | Care or higher | Commerce Pro eligible; provider actions still require connection/capability |
| Commerce Pro eligible | Growth or Priority subscription | Eligible Virtue commerce features only when shipped and allowed |

Professional + Care is the minimum Commerce Pro bundle. The repository's `custom` website value needs explicit verification against the commercial Growth website package. Audit active/grace/past-due/expired behavior using existing resolver conventions. Plans/prices/entitlements are data, not new hardcoded billing constants. Audit and report grandfathered customers before restriction. Subscription changes must not delete products or silently unpublish storefronts. No separate Commerce Pro recurring add-on at launch; no live price changes.

`types/database.types.ts` includes the new table/RPC definitions generated against a local database and selectively merged to avoid unrelated generator churn. Regenerate using the project's canonical workflow after final schema work, and inspect the result.

### 3. Lead Hub, live updates and existing lead actions

`queries/leads.ts` and `leads/presentation.ts` add real period/product filters, counts and activity with workspace timezone boundaries. Reuse existing detail/read/unread/status/notes/reply/notification controls and their role checks. Verify filter preservation across detail/back links, search, pagination and date changes, including DST and multi-site cases.

`LiveDashboardSync` now includes leads, lead_events and workspace_brands. It defers refresh while editing fields or selecting text. Review `focusout` timing and controller dirty/wake behavior: focusout may observe the previous active element. Verify event deduplication, reconnect/polling, tenant scope, idle refresh and preserving selection, unsaved inputs, scroll and focus. Verify publication/RLS configuration in a staging environment. Keep “Recent activity” unless freshness is authoritative. Gmail currently prepares drafts; do not claim replies were sent or synchronized.

### 4. Product inquiry capture and Spotlight

The contact request schema accepts up to eight stable `{collectionId,productId,variantId?}` references. Browser/legacy adapters and `WebsiteContactHost` accept references. A service-only capture wrapper validates published records on the same website and makes a trusted inquiry-time snapshot. Client-supplied titles/snapshots are not trusted. Keep origin/Turnstile/rate limit/idempotency/outbox protections intact.

**Still required:** trace and implement product/variant references through every real public product-page/contact interaction (Professional, Express, design-engine/runtime, exported pages). The props and legacy data attributes alone are not complete end-to-end capture. Never infer a product from message text or names. General inquiries stay unlinked; multiple products must work.

Audit atomic/idempotent behavior, foreign-tenant references, removed/archived/restricted products and invalid variants. Fix user-facing variant labels (SQL currently serializes option values) and keys when an inquiry includes multiple variants of one product. Decide safe historical snapshot visibility when product access changes, without leaking restricted catalogs or losing historical inquiry meaning.

`getSpotlight` queries count aggregation then fetches products/media per reference. Remove avoidable sequential/N+1 work, apply bounded queries and clarify failure behavior. Verify authorized current media + historical labels, selected-unlinked behavior, count/time scope and most-enquired tie-breaking by recency. Review draft vs published data choices. Product detail has a small all-time inquiries panel; preserve context/date where appropriate. No fake associations.

### 5. Bookings integration

`ProductBookingLink`, its save action and migration 71 provide draft linkage infrastructure. **The Bookings route does not yet consume the `resource` parameter used by the new links.** Wire real resource selection/filtering and date availability; verify the links actually target the correct resource and website. Respect existing Bookings capability flags and entitlements in UI, actions and RPC. Add migration71-specific tenant, permission, archival/deletion and invalid-link tests. Preserve existing lead-to-booking history routes. Product stock never confirms a reservation.

### 6. Workspace brand functionality

`lib/vigil/brand/{theme,service}.ts`, `actions/workspace-brand.ts`, `WorkspaceBrandForm`, scoped AppFrame variables and settings/layout plumbing exist. It seeds palette/icon from the website, supports preview/save/discard/reset, preserves member light/dark selection and uses contrast-adjusted functional accents.

Complete authenticated verification: owner/manager vs member, cross-workspace isolation, workspace switches, draft navigation, failed saves, persisted reload, reset-to-current-website behavior, missing/invalid logos and workspace fallback. The form reuses a generic draft guard whose language includes Publish: make branding's save/discard semantics accurate. `secondary_color` is stored as a token but its intended selective chart/emphasis consumption needs completion. Keep all chart series and semantic meanings distinguishable. Test actual contrast on the warm canvas, cards, selected nav, disabled/focus states, and extreme light/dark colors rather than only pure white/black helper tests. Avoid stale cached themes. Consider approved Files media for logos if consistent with existing architecture; no arbitrary server-side logo fetches.

### 7. Shopify connection and provider behavior

No working Shopify integration, OAuth app configuration, verified credentials or approved distribution setup was found. Do not claim Commerce Pro is connected. Complete independent architecture and tests; surface exact external prerequisites when needed.

Using current official docs, establish: intended Shopify app/distribution model and installation process; registered client ID/secret and allowed redirect URLs; required read scopes first, separate confirmed write scopes; protected server-side token storage/rotation/uninstall lifecycle; tenant/store binding; state/nonce and callback validation; HMAC-verified webhooks with replay/idempotency handling; API version/rate-limit strategy; initial sync, cursors, retries/backoff and reconciliation; stale-state timestamps and reconnect UX. Reuse repository integrations/jobs/provider_links patterns. Never put credentials or admin calls in browser bundles/logs.

First deliver real authorized connected read views through the provider boundary, using the finished screen designs. Native products remain available without Shopify. Shopify is authoritative for its products/variants/prices/inventory/checkout/orders/payments/taxes/shipping. Expose contextual Open in Shopify only for authorized validated stores. Only show a Connect Store action once it actually initiates connection. Then implement verified product/media/pricing/variant/publishing writes with validation, conflict and unsaved-edit preservation and confirmed provider success. Keep inventory adjustments, bulk actions, orders and advanced analytics phased out unless separately supported and verified. Detailed analytics stay in Insights; availability stays in Bookings.

## Verification and completion expectations

Design-session verification is recorded in DESIGN_REVIEW.md. It does **not** prove authenticated browser workflows, provider sync or hosted rollout. Finish meaningful tests and a local/staging end-to-end pass covering:
- Real general and product-linked contact submission → capture/outbox → refreshed authorized inbox → detail → note/status/read state/reply action.
- Tenant isolation on reads/writes/media/branding/providers, every role and direct-route bypass attempt.
- Brand preview/save/reset + personal light/dark + workspace switching.
- Package matrix, expired/changed subscriptions, legitimate legacy entitlements and unchanged published sites.
- Native editor create/edit/save/publish/unpublish/archive, conflicts, media and multi-section storefront compatibility with stable IDs/output.
- Multi-product/variant snapshots after rename/removal; correct Spotlight and date counts; actual Bookings resource navigation.
- Shopify connect/read/reconnect/stale/error/retry/confirmed-save where test access exists. Clearly identify anything requiring credentials.
- Responsive screenshots and keyboard/focus behavior after wiring. Preserve the compact title system and content-first layouts.

Use `NODE_OPTIONS=--max-old-space-size=8192 npm run typecheck` if the default heap fails in this large repository. Use a supported Node version if available (this host currently has v23.6.0 and warns for Vitest engines). Run focused tests, production build and full local database validation as appropriate. Do not broaden/repeat tests without a concrete reason.

Before production, prepare an ordered migration/application rollout with compatibility checks, entitlements/legacy audit and reversible feature switches. Rollback must preserve all catalog revisions, new inquiries, branding and relationship data; never restore old data over new client edits. No production DB migrations, deployments, billing mutations or customer messaging have occurred in this work. Keep those separate from local/staging implementation.

Continue autonomously through authorized local work. Report completed flows, actual verification, exact remaining external dependencies and rollout/rollback instructions. Do not redesign the dashboard or spend the session only planning.
