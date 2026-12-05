import { createAdminClient } from '@/lib/supabase/admin';
import { shopSchema, validWebhook } from '@/lib/vigil/products/shopify/protocol';

const limit = 128 * 1024;
export async function POST(request: Request) {
  // Uninstall revocation remains operational when the storefront feature switch is off.
  const secret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!secret) return new Response(null, { status: 404 });
  if (Number(request.headers.get('content-length')) > limit || !request.body)
    return new Response(null, { status: 413 });
  const stream = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await stream.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await stream.cancel();
        return new Response(null, { status: 413 });
      }
      chunks.push(value);
    }
  } finally {
    stream.releaseLock();
  }
  const body = Buffer.concat(chunks);
  if (!validWebhook(body, request.headers.get('x-shopify-hmac-sha256'), secret))
    return new Response(null, { status: 401 });
  if (request.headers.get('x-shopify-topic') !== 'app/uninstalled') return new Response(null, { status: 204 });
  const event = request.headers.get('x-shopify-webhook-id');
  const time = Date.parse(request.headers.get('x-shopify-triggered-at') ?? '');
  try {
    const payload = JSON.parse(body.toString('utf8'));
    const shop = shopSchema.parse(payload.myshopify_domain);
    if (shop !== request.headers.get('x-shopify-shop-domain') || !event || !Number.isFinite(time))
      return new Response(null, { status: 400 });
    const { error } = await createAdminClient().rpc('record_shopify_uninstall', { p_shop: shop, p_event: event, p_at: new Date(time).toISOString() });
    return new Response(null, { status: error ? 503 : 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
