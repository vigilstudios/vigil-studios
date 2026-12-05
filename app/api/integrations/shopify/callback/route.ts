import { cookies } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import { callbackParams, configuration, stateHash } from '@/lib/vigil/products/shopify/protocol';
import { completeConnection, shopifyWorkspace } from '@/lib/vigil/products/shopify/service';

export async function GET(request: Request) {
  const config = configuration();
  if (!config) return new Response('Shopify setup is unavailable.', { status: 404 });
  const jar = await cookies();
  const target = new URL('/dashboard/products?view=shopify', config.origin);
  const url = new URL(request.url);
  const callback = callbackParams(url.searchParams, config.secret, jar.get('vigil-shopify-state')?.value);
  if (!callback) return new Response('Shopify authorization could not be verified.', { status: 400 });
  jar.set('vigil-shopify-state', '', { maxAge: 0, secure: true, httpOnly: true, sameSite: 'lax', path: '/api/integrations/shopify/callback' });
  try {
    const { data: challenge, error } = await createAdminClient().from('shopify_oauth_states').delete()
      .eq('state_hash', stateHash(callback.state)).eq('shop', callback.shop).gt('expires_at', new Date().toISOString())
      .select('website_id,organization_id,user_id').maybeSingle();
    if (error || !challenge) throw error ?? new Error('Expired challenge');
    const ctx = await shopifyWorkspace(challenge.website_id, true);
    if (ctx.organization.id !== challenge.organization_id || ctx.user.id !== challenge.user_id) throw new Error('Authorization context changed');
    target.searchParams.set('website', challenge.website_id);
    await completeConnection(config, challenge.website_id, challenge.organization_id, callback.shop, callback.code);
  } catch {
    target.searchParams.set('notice', 'connection-failed');
  }
  return Response.redirect(target, 303);
}
