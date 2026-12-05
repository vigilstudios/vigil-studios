# Lead Hub, Products and workspace branding rollout

## Release scope

Native Products retains the existing `website_content_collections` records, publication revisions, media references and storefront bindings. The dashboard list reads a product projection. Save, publish, unpublish and trash use the existing transactional content RPC and revision checks. Professional and Growth Site use the existing `professional` and `custom` website kinds. Growth and Priority subscriptions are evaluated separately. [Vigil package mapping](../../business/PACKAGES.md)

Managed Express and Professional pages with published design-engine product bindings can display product inquiry forms when `VIGIL_PRODUCT_INQUIRIES_ENABLED=true`. General forms retain their behavior. Existing standalone HTML needs explicit product IDs in `data-vigil-collection` and `data-vigil-product`, or a JSON reference array in `data-vigil-products` at its integration boundary. Publish or re-export those specific pages to enable that path. Existing unmarked HTML remains general. The managed runtime uses the app's matching browser bundle when these forms are enabled and retains each site's pinned bundle otherwise. Retain all previously published bundle directories.

A lead keeps its inquiry-time title and variant label after catalog access is lost. In that case Lead Hub still shows the historical context and linked inquiry count. Current media, catalog links and booking actions require current authorization. Availability uses the Bookings reservation predicate for fixed services and the separate party-size flow for dining tables.

## Before promoting the app

1. Check the production migration ledger against the intended base. Review any schema drift in `save_website_content`, `reserve_content_media`, `attach_content_library_media`, `validate_content_records`, existing grants and content policies. Migration 69 supplies explicit definitions based on the repository's migration 68 schema. Resolve drift before applying it.
2. Review the legacy candidates with the query below on an authorized read replica or staging copy before restriction. Record which sites already had legitimate editing access. Migration 69 records eligible live exceptions that would otherwise lose standard management access. Keep the ledger private. No customer data was read from production for this handoff.
3. Apply 69 → 70 → 71 → 72 through the normal ordered migration process. The DDL is transactional per migration. The plan seed and ledger inserts can safely encounter existing rows. Check grants, website-attributed subscriptions and publication membership after application. For Realtime, verify that `leads`, `lead_events` and `workspace_brands` appear in `supabase_realtime` under the intended tenant policies.
4. Promote the app with Shopify and managed product inquiry flags disabled. Smoke-check authenticated dashboards, all Products package combinations, legacy Content Hub redirects, delivery and existing general contact. Enable managed inquiries in staging first and exercise the actual website origin, verification provider, export rewrites and production bundle pairing. Retain the current general contact adapter for standalone sites.
5. Enable the Shopify read pilot on an isolated pilot environment only after completing the provider checks below. No separate Commerce Pro subscription item or price changes are required.

The pre-69 candidate query returns a review list. Resolve each website's kind and existing plan overrides before assigning an exception.

```sql
select distinct w.id as website_id, w.organization_id, p.kind, f.plan_code
from public.website_content_collections c
join public.websites w on w.id=c.website_id and w.organization_id=c.organization_id
join public.projects p on p.id=w.project_id
cross join lateral (
  select distinct plan_code from vigil.website_features(w.id)
) f
where c.module='products' and c.enabled and w.status='live'
  and vigil.content_eligible(w.id)
order by w.organization_id,w.id;
```

After 69, review `vigil.legacy_product_access` and compare draft/published revision counts and website binding keys to the pre-release results. The website resolver uses the latest most specifically attributed subscription, including coverage through the current paid period where existing conventions allow it.

## Shopify Commerce Pro pilot

For unrelated merchants, choose a standalone publicly distributed Shopify app and obtain the distribution approval and compliant install entry point before exposing the connection outside approved development stores. Custom distribution is suitable for a single merchant, eligible stores within its Shopify Plus organization, or a development-store pilot. The standalone authorization path uses expiring offline tokens. The implementation reserves one store per website and prevents the same store from being bound to another website. An owner or manager must initiate and complete authorization in the same signed-in workspace. [Shopify distribution](https://shopify.dev/docs/apps/launch/distribution), [Standalone authorization](https://shopify.dev/docs/apps/build/authentication-authorization/authenticate-standalone-apps)

- Register the application origin and the exact `https://<vigil-host>/api/integrations/shopify/callback` redirect URL. Set `SHOPIFY_ORIGIN`, `SHOPIFY_CLIENT_ID` and `SHOPIFY_CLIENT_SECRET` in server-only environment configuration.
- Set `SHOPIFY_ACTIVE_KEY_ID` and `SHOPIFY_ENCRYPTION_KEYS`. The latter maps key IDs to Base64-encoded 32-byte keys. Preserve previous decryption keys while rotating the active key, and verify successful reconnect or refresh before retiring them.
- Start with `read_products,read_inventory`. Register the `app/uninstalled` topic on `/api/webhooks/shopify` and verify the actual provider payload, HMAC, repeat delivery and token revocation with the development store. Complete Shopify's required compliance webhooks and app-review requirements before public distribution. [Shopify webhook verification](https://shopify.dev/docs/apps/build/webhooks/verify-deliveries)
- Verify the pinned Admin GraphQL 2026-10 responses, catalog and variant cursors, empty collections, throttling, token refresh/expiry and the ineligible or impersonating paths. The pilot reads Shopify on demand with bounded pages. It records the last successful read and reports a failed read without displaying it as a current catalog. There is no retained catalog snapshot, background reconciliation, catalog change webhook or mutation workflow in this implementation. [Admin GraphQL reference](https://shopify.dev/docs/api/admin-graphql/latest)
- Keep `VIGIL_SHOPIFY_ENABLED=false` until the real install, permissions and development-store acceptance pass. Product/media/variant/pricing/publishing writes still require separate scoped provider verification and a confirmed-save workflow. Inventory adjustments, bulk actions, orders and advanced analytics remain later phases.

## Rollback

Disable `VIGIL_PRODUCT_INQUIRIES_ENABLED` to return managed pages to the prior contact behavior. Keep the linked capture RPC available for already loaded pages and clients that still send explicit references. Disable `VIGIL_SHOPIFY_ENABLED` to close the provider UI and start/callback paths. Keep the deployed uninstall handler and its signing secret active while installations remain.

Restore the preceding compatible application revision if a broader rollback is needed. When the old UI requires old Content Hub permissions, use a reviewed forward SQL migration to restore the prior RPC definitions and RLS policy predicates while leaving the catalog and history in place. Keep all product rows, draft and published revisions, inquiry metadata, workspace brands, resource links, OAuth revocation history and runtime bundles. Avoid replacing live data with a pre-release backup.

## Verification boundaries

Database checks cover migrations, tenant RLS, concurrency, multi-variant snapshot labels, idempotent outbox capture, historical behavior, booking relationship permissions and date slots, and Shopify store claims and uninstall replay. The opt-in `lead-products-release-e2e.test.ts` uses loopback Supabase, a real signed-in owner, real database RPCs and the managed runtime renderer. It substitutes the external CAPTCHA approval and makes no outbound customer notification. Hosted origin/TLS, live CAPTCHA, email delivery and real Shopify connection require staging credentials and provider configuration.
