import 'server-only';

import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { OrgContext } from '@/lib/vigil/auth/session';
import type { DbClient } from '@/lib/vigil/types';
import type { Database } from '@/types/database.types';

export const workspaceProductPhotos = 'workspace-product-photos';
export const workspaceProductHref = (id?: string) => `/dashboard/products/native${id ? `/${id}` : ''}`;
export const workspaceProductPhoto = (id: string) => `/api/products/catalog/${id}/photo`;

export const workspaceCatalogAccess = cache(async (organization: string) => {
  const client = await createClient();
  const { data, error } = await client.rpc('workspace_product_access', { p_organization: organization });
  if (error && error.code !== 'PGRST202') throw error;
  const access = data as { catalog?: boolean; edit?: boolean } | null;
  return { catalog: access?.catalog === true, edit: access?.edit === true };
});

export function canEditWorkspaceProducts(ctx: OrgContext) {
  return !ctx.isImpersonating && ctx.organization.status === 'active' && ['owner', 'manager'].includes(ctx.role);
}

const productFields = 'id,title,description,category,price_label,photo_path,photo_bytes,archived_at,revision' as const;
type CatalogRow = Pick<Database['public']['Tables']['workspace_products']['Row'],
  'id' | 'title' | 'description' | 'category' | 'price_label' | 'photo_path' | 'archived_at' | 'created_at' | 'revision'>;

export async function workspaceProduct(client: DbClient, organization: string, id: string) {
  const { data, error } = await client.from('workspace_products').select(productFields)
    .eq('organization_id', organization).eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function workspaceProducts(client: DbClient, organization: string) {
  const products: CatalogRow[] = [];
  const batchSize = 250;
  let after: string | undefined;
  for (;;) {
    const query = client.from('workspace_products').select('id,title,description,category,price_label,photo_path,archived_at,created_at,revision')
      .eq('organization_id', organization).order('id').limit(batchSize);
    const { data, error } = await (after ? query.gt('id', after) : query);
    if (error) throw error;
    products.push(...data);
    if (data.length < batchSize) break;
    after = data[data.length - 1].id;
  }
  return products.sort((first, second) => second.created_at.localeCompare(first.created_at));
}
