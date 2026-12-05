import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { createDomainSecretCodec } from '@/lib/vigil/domain-engine/secrets';

export const shopSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.myshopify\.com$/);
const scopes = ['read_products', 'read_inventory'];
export const apiVersion = '2026-10';
export const stateHash = (state: string) => createHash('sha256').update(state).digest('hex');

export function configuration() {
  const { VIGIL_SHOPIFY_ENABLED, SHOPIFY_CLIENT_ID: clientId, SHOPIFY_CLIENT_SECRET: secret, SHOPIFY_ORIGIN } = process.env;
  if (VIGIL_SHOPIFY_ENABLED !== 'true' || !clientId || !secret || !SHOPIFY_ORIGIN) return null;
  try {
    const origin = new URL(SHOPIFY_ORIGIN);
    if (origin.protocol !== 'https:' || origin.origin !== SHOPIFY_ORIGIN) return null;
    const codec = createDomainSecretCodec({
      VIGIL_DOMAIN_ACTIVE_KEY_ID: process.env.SHOPIFY_ACTIVE_KEY_ID,
      VIGIL_DOMAIN_ENCRYPTION_KEYS: process.env.SHOPIFY_ENCRYPTION_KEYS,
    });
    return { clientId, secret, origin: origin.origin, codec };
  } catch {
    return null;
  }
}
export type ShopifyConfig = NonNullable<ReturnType<typeof configuration>>;
export function authorizationUrl(config: ShopifyConfig, shop: string, state: string) {
  const url = new URL(`https://${shopSchema.parse(shop)}/admin/oauth/authorize`);
  url.search = new URLSearchParams({
    client_id: config.clientId, scope: scopes.join(','), state,
    redirect_uri: `${config.origin}/api/integrations/shopify/callback`,
  }).toString();
  return url.href;
}

export function callbackParams(query: URLSearchParams, secret: string, nonce?: string, now = Date.now()) {
  const values = [...query];
  if (new Set(query.keys()).size !== values.length) return null;
  const signed = new URLSearchParams(values.filter(([key]) => key !== 'hmac'));
  signed.sort();
  const hex = query.get('hmac');
  if (!hex || !/^[a-f\d]{64}$/i.test(hex)) return null;
  // Shopify's standalone callback signs sorted key=value pairs.
  const message = [...signed].map(([key, value]) => `${key}=${value}`).join('&');
  const digest = createHmac('sha256', secret).update(message).digest();
  if (!timingSafeEqual(digest, Buffer.from(hex, 'hex'))) return null;
  const shop = shopSchema.safeParse(query.get('shop'));
  const state = query.get('state'), code = query.get('code'), time = Number(query.get('timestamp')) * 1000;
  if (!shop.success || !state || state !== nonce || !code || !/^[A-Za-z0-9_-]{40,64}$/.test(state) || !Number.isFinite(time) || Math.abs(now - time) > 10 * 60_000) return null;
  return { shop: shop.data, state, code };
}

export function validWebhook(body: Uint8Array, signature: string | null, secret: string) {
  if (!signature || !/^[a-zA-Z0-9+/]{43}=$/.test(signature)) return false;
  return timingSafeEqual(createHmac('sha256', secret).update(body).digest(), Buffer.from(signature, 'base64'));
}
const responseSchema = z.object({
  access_token: z.string().min(1), refresh_token: z.string().min(1),
  expires_in: z.number().positive(), refresh_token_expires_in: z.number().positive(),
  scope: z.string(),
});
export type Tokens = { access: string; refresh: string; expires: number; refreshExpires: number };
export class ShopifyAccessError extends Error {}
export async function shopifyTokens(config: ShopifyConfig, shop: string, grant: { code: string } | { refresh_token: string }) {
  const response = await fetch(`https://${shopSchema.parse(shop)}/admin/oauth/access_token`, {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId, client_secret: config.secret,
      ...('code' in grant ? { code: grant.code, expiring: '1' } : { ...grant, grant_type: 'refresh_token' }),
    }),
  });
  if ([400, 401, 403].includes(response.status)) throw new ShopifyAccessError('Shopify authorization is required.');
  if (!response.ok) throw new Error('Shopify token exchange is temporarily unavailable.');
  const token = responseSchema.parse(await response.json());
  const granted = new Set(token.scope.split(','));
  if (!scopes.every(scope => granted.has(scope))) throw new ShopifyAccessError('Shopify catalog permissions are missing.');
  const now = Date.now();
  return { access: token.access_token, refresh: token.refresh_token, expires: now + token.expires_in * 1000, refreshExpires: now + token.refresh_token_expires_in * 1000 };
}
