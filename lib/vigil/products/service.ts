import 'server-only';

import { createClient } from '@/lib/supabase/server';
import { requireOrgContext } from '@/lib/vigil/auth/session';
import type { DbClient } from '@/lib/vigil/types';
import { contentSites, contentCollections } from '@/lib/vigil/content/service';
import { productAccess } from './access';

export { productAccess } from './access';

export async function productSites(client: DbClient, org: string, knownSites?: Awaited<ReturnType<typeof contentSites>>) {
  const sites = knownSites ?? await contentSites(client, org);
  return Promise.all(sites.map(async site => ({ ...site, products: await productAccess(client, site.id) })));
}

export async function getProductWorkspace(website?: string) {
  const ctx = await requireOrgContext('/dashboard/products');
  const client = await createClient();
  const sites = await productSites(client, ctx.organization.id);
  const site = website ? sites.find(candidate => candidate.id === website) : (
    sites.find(candidate => candidate.products.native && candidate.products.live)
    ?? sites.find(candidate => candidate.products.native)
    ?? (ctx.staffRole ? sites.find(candidate => candidate.products.enabled) : undefined)
  );
  const allowed = Boolean(site && ((site.products.native && site.products.live) || ctx.staffRole));
  const collections = site && allowed
    ? (await contentCollections(client, site.id, ctx.organization.id)).filter(collection => collection.binding.module === 'products') : [];
  const canWrite = allowed && Boolean(
    (ctx.isImpersonating && ctx.staffRole) || (site?.products.edit && ['owner', 'manager'].includes(ctx.role)),
  );
  return { ctx, sites, site, collections, allowed, canWrite };
}
