'use server';

import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { authorizationUrl, configuration, shopSchema, stateHash } from '@/lib/vigil/products/shopify/protocol';
import { shopifyWorkspace } from '@/lib/vigil/products/shopify/service';

export async function connectShopify(form: FormData) {
  const website = z.uuid().safeParse(form.get('website'));
  const shop = shopSchema.safeParse(form.get('shop'));
  if (!website.success) redirect('/dashboard/products');
  const returnPath = `/dashboard/products?website=${website.data}&view=shopify`;
  if (!shop.success) redirect(`${returnPath}&notice=invalid-shop`);
  const config = configuration();
  if (!config) redirect(returnPath);
  const ctx = await shopifyWorkspace(website.data, true);
  const db = createAdminClient();
  const nonce = randomBytes(32).toString('base64url');
  const now = Date.now();
  await db.from('shopify_oauth_states').delete().lt('expires_at', new Date(now).toISOString());
  const { error } = await db.from('shopify_oauth_states').insert({
    state_hash: stateHash(nonce), expires_at: new Date(now + 600_000).toISOString(),
    website_id: website.data, organization_id: ctx.organization.id, user_id: ctx.user.id, shop: shop.data,
  });
  if (error) redirect(`${returnPath}&notice=connection-failed`);
  (await cookies()).set('vigil-shopify-state', nonce, { maxAge: 600, secure: true, httpOnly: true, sameSite: 'lax', path: '/api/integrations/shopify/callback' });
  redirect(authorizationUrl(config, shop.data, nonce));
}
