import { createHmac, randomBytes } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authorizationUrl, callbackParams, configuration, shopSchema, shopifyTokens, validWebhook } from './protocol';

const shop = 'example-store.myshopify.com';
const secret = 'local-shopify-test-secret';
const nonce = randomBytes(32).toString('base64url');

function configure() {
  vi.stubEnv('VIGIL_SHOPIFY_ENABLED', 'true');
  vi.stubEnv('SHOPIFY_ORIGIN', 'https://dashboard.example.com');
  vi.stubEnv('SHOPIFY_CLIENT_ID', 'fixture-client');
  vi.stubEnv('SHOPIFY_CLIENT_SECRET', secret);
  vi.stubEnv('SHOPIFY_ACTIVE_KEY_ID', 'test');
  vi.stubEnv('SHOPIFY_ENCRYPTION_KEYS', JSON.stringify({ test: randomBytes(32).toString('base64') }));
  return configuration()!;
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('Shopify connection protocol', () => {
  it('only accepts a canonical Shopify store hostname and sends read scopes', () => {
    expect(shopSchema.safeParse('other.example.com').success).toBe(false);
    expect(shopSchema.safeParse('example.myshopify.com@other.example.com').success).toBe(false);
    const url = new URL(authorizationUrl(configure(), shop, nonce));
    expect(url.host).toBe(shop);
    expect(url.searchParams.get('scope')).toBe('read_products,read_inventory');
    expect(url.searchParams.get('redirect_uri')).toBe('https://dashboard.example.com/api/integrations/shopify/callback');
  });

  it('verifies callback HMAC, nonce and freshness before token exchange', () => {
    const now = 1_800_000_000_000;
    const query = new URLSearchParams({
      shop, state: nonce, code: 'test-code', timestamp: String(now / 1000), host: 'encoded=',
    });
    const message = [...query].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join('&');
    query.set('hmac', createHmac('sha256', secret).update(message).digest('hex'));
    expect(callbackParams(query, secret, nonce, now)).toEqual({ shop, state: nonce, code: 'test-code' });
    expect(callbackParams(query, secret, 'different-state', now)).toBeNull();
    expect(callbackParams(query, secret, nonce, now + 601_000)).toBeNull();
    query.append('shop', shop);
    expect(callbackParams(query, secret, nonce, now)).toBeNull();
  });

  it('requires an expiring pair with all requested scopes and keeps tokens encrypted per workspace', async () => {
    const config = configure();
    const response = { scope: 'read_products,read_inventory', access_token: 'access', refresh_token: 'refresh', expires_in: 3600, refresh_token_expires_in: 90 * 86400 };
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify(response)));
    vi.stubGlobal('fetch', request);
    const tokens = await shopifyTokens(config, shop, { code: 'test-code' });
    expect(request.mock.calls[0][1].body.get('expiring')).toBe('1');
    expect(request.mock.calls[0][1].redirect).toBe('error');
    const context = { organizationId: 'a0000000-0000-4000-8000-000000000001', recordId: 'a0000000-0000-4000-8000-000000000002', purpose: 'shopify_catalog' as const };
    const bundle = config.codec.encrypt(tokens, context);
    expect(bundle).not.toContain('"refresh"');
    expect(config.codec.decrypt(bundle, context)).toEqual(tokens);
    expect(() => config.codec.decrypt(bundle, { ...context, organizationId: context.recordId })).toThrow();
    request.mockResolvedValueOnce(new Response(JSON.stringify({ ...response, scope: 'read_products' })));
    await expect(shopifyTokens(config, shop, { refresh_token: 'previous' })).rejects.toThrow('permissions');
    expect(request.mock.calls[1][1].body.get('grant_type')).toBe('refresh_token');
  });

  it('checks the raw webhook bytes and rejects mutated deliveries', () => {
    const payload = Buffer.from(JSON.stringify({ myshopify_domain: shop }));
    const signature = createHmac('sha256', secret).update(payload).digest('base64');
    expect(validWebhook(payload, signature, secret)).toBe(true);
    expect(validWebhook(Buffer.concat([payload, Buffer.from(' ')]), signature, secret)).toBe(false);
    expect(validWebhook(payload, 'tampered', secret)).toBe(false);
  });
});
