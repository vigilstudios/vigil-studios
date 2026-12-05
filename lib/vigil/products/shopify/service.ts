import 'server-only';
import { randomUUID } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { requireOrgContextOrThrow } from '@/lib/vigil/auth/session';
import { ForbiddenError } from '@/lib/vigil/auth/errors';
import { productAccess } from '../access';
import { shopSchema, ShopifyAccessError, shopifyTokens, type ShopifyConfig, type Tokens } from './protocol';
import type { Database } from '@/types/database.types';

export async function shopifyWorkspace(website: string, manage = false) {
  const ctx = await requireOrgContextOrThrow();
  if (ctx.isImpersonating || manage && !['owner', 'manager'].includes(ctx.role)) throw new ForbiddenError();
  const db = await createClient();
  const { data, error } = await db.from('websites').select('status').eq('id', website).eq('organization_id', ctx.organization.id).maybeSingle();
  if (error) throw error;
  if (data?.status !== 'live' || !(await productAccess(db, website)).commerce) throw new ForbiddenError();
  return ctx;
}
type Credential = Database['public']['Tables']['shopify_credentials']['Row'];
export async function connection(website: string, organization: string) {
  const db = createAdminClient();
  const { data: credentials, error } = await db.from('shopify_credentials').select('*').eq('organization_id', organization).eq('website_id', website).maybeSingle();
  if (error) throw error;
  if (!credentials) return null;
  const { data: link, error: linkError } = await db.from('provider_links').select('external_id')
    .eq('id', credentials.provider_link_id).eq('entity_id', website).eq('entity_type', 'website')
    .eq('provider', 'other').eq('resource_kind', 'shopify_store').maybeSingle();
  if (linkError) throw linkError;
  return link ? { shop: shopSchema.parse(link.external_id), credentials } : null;
}
const tokenContext = (website: string, organization: string) => ({
  recordId: website, organizationId: organization, purpose: 'shopify_catalog' as const,
});

export async function completeConnection(config: ShopifyConfig, website: string, organization: string, shop: string, code: string) {
  const db = createAdminClient();
  const lease = randomUUID();
  const { data, error } = await db.rpc('reserve_shopify_connection', { p_website: website, p_org: organization, p_shop: shop, p_lease: lease });
  if (error) throw error;
  if (!data) throw new ForbiddenError();
  try {
    const tokens = await shopifyTokens(config, shop, { code });
    const { data: updated, error } = await db.from('shopify_credentials').update({
      sealed_tokens: config.codec.encrypt(tokens, tokenContext(website, organization)),
      connected_at: new Date().toISOString(), last_read_at: null,
      lease_id: null, lease_until: null,
    }).eq('website_id', website).eq('organization_id', organization).eq('lease_id', lease).select('website_id').maybeSingle();
    if (error || !updated) throw error ?? new Error('Shopify connection changed during authorization.');
  } finally {
    await db.from('shopify_credentials').update({ lease_id: null, lease_until: null }).eq('website_id', website).eq('lease_id', lease);
  }
}

export class ShopifyBusyError extends Error {}
export async function accessToken(config: ShopifyConfig, shop: string, row: Credential) {
  if (!row.sealed_tokens) throw new ShopifyAccessError('Reconnect required.');
  const context = tokenContext(row.website_id, row.organization_id);
  const token = config.codec.decrypt<Tokens>(row.sealed_tokens, context);
  if (token.expires > Date.now() + 120_000) return token.access;
  if (token.refreshExpires <= Date.now()) throw new ShopifyAccessError('Reconnect required.');
  const db = createAdminClient(), lease = randomUUID(), now = new Date();
  const { data, error } = await db.from('shopify_credentials').update({ lease_id: lease, lease_until: new Date(+now + 45_000).toISOString() })
    .eq('website_id', row.website_id).eq('organization_id', row.organization_id)
    .eq('sealed_tokens', row.sealed_tokens).or(`lease_until.is.null,lease_until.lte.${now.toISOString()}`).select('website_id').maybeSingle();
  if (error) throw error;
  if (!data) throw new ShopifyBusyError();
  try {
    const next = await shopifyTokens(config, shop, { refresh_token: token.refresh });
    const { data: updated, error } = await db.from('shopify_credentials').update({ sealed_tokens: config.codec.encrypt(next, context) })
      .eq('website_id', row.website_id).eq('lease_id', lease).select('website_id').maybeSingle();
    if (error || !updated) throw error ?? new ShopifyAccessError('Reconnect required.');
    return next.access;
  } catch (error) {
    if (error instanceof ShopifyAccessError)
      await db.from('shopify_credentials').update({ sealed_tokens: null }).eq('website_id', row.website_id).eq('lease_id', lease);
    throw error;
  } finally {
    await db.from('shopify_credentials').update({ lease_id: null, lease_until: null }).eq('website_id', row.website_id).eq('lease_id', lease);
  }
}
