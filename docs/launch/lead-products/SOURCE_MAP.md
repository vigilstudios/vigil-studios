# Lead Hub, workspace branding and Products

Base: local origin/main b02f71f, branch codex/lead-hub-products-branding in the existing clean vigil-lead-hub-redesign worktree. Original main and other in-progress worktrees are untouched.

| Domain | Source and compatibility boundary |
| --- | --- |
| Shell | dashboard/layout.tsx → AppShell/AppFrame, WorkspaceBrand; lifecycle-based showWebsitePreview, Bookings access retained |
| Leads | dashboard/leads and [leadId], queries/leads, actions/leads; RLS and requireOrgContext; personal Gmail draft/reply preference is not sent-reply tracking |
| Capture | api/contact/[websiteId] → contact/http → capture_website_lead; origin, Turnstile, bounded requests, rate limits, idempotency and notification outbox |
| Refresh | LiveDashboardSync + dashboard-refresh; tenant filters and coalescing; rail says Recent activity |
| Theme | workspace icon from deployed site, member ThemeSwitch; new workspace palette must scope to AppFrame, never document theme |
| Catalog owner | website_content_collections draft/published JSON, stable collection UUID + record UUID, revision CAS/history, media refs |
| Storefront | content/professional applyBindings, content/delivery and export, Express export/runtime, design-engine/content/products materializeProducts and settings.catalogue/productIds; shared catalog keys remain unchanged |
| Existing editor | CollectionEditor + ContentEntryEditor + DraftNavigation; preserve validation, media ownership, featured order, archive/trash, published slugs, drafts and conflict retention |
| Entitlements | resolve_website_entitlements/vigil.website_features (website-attributed subscription), existing plan rows; build kind is independent of subscription code |
| Shopify | No existing adapter, OAuth app or catalog connection found; no verified connection credentials or app distribution configuration. Do not advertise working connection or writes. |

Storage stays in place. Products becomes the client write owner; Content Hub retains editorial collections and links to Products. No record copying or destructive backfill is needed. Existing legitimate access is recorded before applying package gates. Publishing continues through existing render validation and transactional RPC. Rollback must keep this storage and all post-cutover revisions; no restore-over-edits migration.
