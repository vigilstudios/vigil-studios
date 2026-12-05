import 'server-only';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import type { CatalogConnection, CatalogProduct, CatalogProvider } from '../contract';
import { accessToken, connection, ShopifyBusyError } from './service';
import { apiVersion, shopSchema, ShopifyAccessError, type ShopifyConfig } from './protocol';

export const storePanels = ['overview', 'catalog', 'inventory', 'collections'] as const;
export const storeProductId = /^gid:\/\/shopify\/Product\/\d+$/;
export const storeCollectionId = /^gid:\/\/shopify\/Collection\/\d+$/;
const pageInfo = z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() });
const connectionSchema = <T extends z.ZodType>(node: T) => z.object({ nodes: z.array(node), pageInfo });
const image = z.object({ url: z.string() }).nullable();
const product = z.object({
  id: z.string().regex(storeProductId), title: z.string(), description: z.string(), productType: z.string(),
  status: z.enum(['ACTIVE', 'ARCHIVED', 'DRAFT', 'UNLISTED']), totalInventory: z.number().nullable(),
  updatedAt: z.string(), tracksInventory: z.boolean(), featuredImage: image,
  variantsCount: z.object({ count: z.number() }).nullable(),
  priceRangeV2: z.object({ minVariantPrice: z.object({ amount: z.string(), currencyCode: z.string() }) }),
});
const collection = z.object({ id: z.string().regex(storeCollectionId), title: z.string(), image, productsCount: z.object({ count: z.number() }).nullable() });
const variant = z.object({ id: z.string(), title: z.string(), sku: z.string().nullable(), price: z.string(), compareAtPrice: z.string().nullable(), inventoryQuantity: z.number().nullable(), inventoryItem: z.object({ tracked: z.boolean() }), image });
const productFields = `id title description productType status totalInventory updatedAt tracksInventory featuredImage { url }
  variantsCount { count } priceRangeV2 { minVariantPrice { amount currencyCode } }`;
const paging = 'pageInfo { hasNextPage endCursor }';

export function shopifyAdminUrl(shop: string, productId?: string) {
  const host = shopSchema.parse(shop);
  const id = productId && storeProductId.test(productId) ? productId.split('/').at(-1) : null;
  return `https://${host}/admin/products${id ? `/${id}` : ''}`;
}

function formatPrice(amount: string, currency: string) {
  try {
    const value = Number(amount);
    return Number.isFinite(value) ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value) : '—';
  } catch {
    return '—';
  }
}
function imageUrl(input: string | undefined) {
  if (!input) return null;
  try {
    const url = new URL(input);
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname === 'cdn.shopify.com' ? url.href : null;
  } catch { return null; }
}
function safeSearch(input: string) {
  // Keep user text inside a single quoted search term, separate from our filters.
  return input.replace(/[\\":()]/g, ' ').trim().slice(0, 80);
}
async function request<T extends z.ZodType>(shop: string, token: string, query: string, variables: object, schema: T): Promise<z.infer<T>> {
  const endpoint = `https://${shopSchema.parse(shop)}/admin/api/${apiVersion}/graphql.json`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { 'X-Shopify-Access-Token': token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    if ([401, 403].includes(response.status)) throw new ShopifyAccessError('Reconnect required.');
    if (response.headers.get('x-shopify-api-version') !== apiVersion && response.ok) throw new Error('Shopify API version changed.');
    const result = response.ok ? await response.json() : null;
    if (response.status === 429 || result?.errors?.some((issue: { extensions?: { code?: string } }) => issue.extensions?.code === 'THROTTLED')) {
      if (attempt === 0) {
        const retryAfter = Number(response.headers.get('retry-after'));
        if (retryAfter <= 2) {
          await new Promise(resolve => setTimeout(resolve, Math.max(500, retryAfter * 1000)));
          continue;
        }
      }
      throw new Error('Shopify is temporarily throttling catalog reads.');
    }
    if (!response.ok || result?.errors?.length) throw new Error('Shopify did not return a complete catalog response.');
    return schema.parse(result?.data);
  }
  throw new Error('Shopify catalog temporarily unavailable.');
}

type StoreProduct = CatalogProduct & { shopStatus: z.infer<typeof product>['status'] };
type StoreCollection = { id: string; title: string; image: string | null; count: number | null };
type StoreVariant = { id: string; title: string; sku: string | null; price: string; compareAt: string | null; inventory: number | null; image: string | null };
type StoreRead = {
  connection: CatalogConnection;
  shop: string | null;
  catalog?: CatalogProvider;
  pageInfo?: z.infer<typeof pageInfo>;
  collections?: StoreCollection[];
  detail?: StoreProduct;
  variants?: StoreVariant[];
  totals?: { active: number; draft: number };
  selectedCollection?: string;
};
type Options = {
  website: string; organization: string; panel: typeof storePanels[number]; query: string;
  cursor: string | null; productId?: string; collectionId?: string;
};

export async function readShopifyCatalog(config: ShopifyConfig, options: Options): Promise<StoreRead> {
  const store = await connection(options.website, options.organization);
  const state: StoreRead = { shop: store?.shop ?? null, connection: { provider: 'shopify', state: 'reconnect_required', lastSyncedAt: store?.credentials.last_read_at ?? null } };
  if (!store) return state;

  const base = `/dashboard/products?website=${options.website}&view=shopify`;
  const project = (row: z.infer<typeof product>): StoreProduct => ({
    id: row.id, collectionId: '', title: row.title, description: row.description, category: row.productType,
    priceLabel: formatPrice(row.priceRangeV2.minVariantPrice.amount, row.priceRangeV2.minVariantPrice.currencyCode),
    image: imageUrl(row.featuredImage?.url), href: `${base}&panel=catalog&product=${encodeURIComponent(row.id)}`,
    status: row.status === 'ARCHIVED' ? 'archived' : row.status === 'DRAFT' ? 'draft' : 'published',
    shopStatus: row.status, inventory: row.tracksInventory ? row.totalInventory : null,
    variants: row.variantsCount?.count, updatedAt: row.updatedAt,
  });
  try {
    const token = await accessToken(config, store.shop, store.credentials);
    const call = <T extends z.ZodType>(query: string, variables: object, schema: T) => request(store.shop, token, query, variables, schema);
    const after = options.cursor;
    if (options.productId) {
      const result = await call(`query CatalogDetail($id:ID!,$after:String){ product(id:$id){ ${productFields}
        variants(first:25,after:$after){ ${paging} nodes { id title sku price compareAtPrice inventoryQuantity inventoryItem { tracked } image { url } } } } }`,
      { id: options.productId, after }, z.object({ product: product.extend({ variants: connectionSchema(variant) }).nullable() }));
      if (result.product) {
        const row = result.product, currency = row.priceRangeV2.minVariantPrice.currencyCode;
        state.detail = project(row);
        state.pageInfo = row.variants.pageInfo;
        state.variants = row.variants.nodes.map(v => ({
          id: v.id, title: v.title, sku: v.sku, price: formatPrice(v.price, currency),
          compareAt: v.compareAtPrice ? formatPrice(v.compareAtPrice, currency) : null,
          inventory: v.inventoryItem.tracked ? v.inventoryQuantity : null, image: imageUrl(v.image?.url),
        }));
      }
    } else if (options.panel === 'collections') {
      const result = await call(`query StoreCollections($after:String){ collections(first:25,after:$after){ ${paging }
        nodes { id title image { url } productsCount { count } } } }`, { after }, z.object({ collections: connectionSchema(collection) }));
      state.pageInfo = result.collections.pageInfo;
      state.collections = result.collections.nodes.map(row => ({ id: row.id, title: row.title, image: imageUrl(row.image?.url), count: row.productsCount?.count ?? null }));
    } else {
      let rows: z.infer<ReturnType<typeof connectionSchema<typeof product>>> | undefined;
      if (options.collectionId) {
        const result = await call(`query CollectionProducts($id:ID!,$after:String){ collection(id:$id){ title products(first:25,after:$after){ ${paging} nodes { ${productFields} } } } }`,
          { id: options.collectionId, after }, z.object({ collection: z.object({ title: z.string(), products: connectionSchema(product) }).nullable() }));
        state.selectedCollection = result.collection?.title;
        rows = result.collection?.products;
      } else {
        const search = safeSearch(options.query);
        const query = [
          options.panel === 'inventory' ? 'status:active' : null,
          search ? `"${search}"` : null,
        ].filter(Boolean).join(' AND ') || null;
        const overview = options.panel === 'overview';
        const result = await call(`query StoreProducts($after:String,$q:String) {
          products(first:${overview ? 8 : 25},after:$after,query:$q,sortKey:UPDATED_AT,reverse:true){ ${paging} nodes { ${productFields} } }
          ${overview ? 'active: productsCount(query:"status:active",limit:null){count} draft: productsCount(query:"status:draft",limit:null){count}' : ''}
        }`, { after, q: query }, z.object({ products: connectionSchema(product), active: z.object({ count: z.number() }).optional(), draft: z.object({ count: z.number() }).optional() }));
        if (result.active && result.draft) state.totals = { active: result.active.count, draft: result.draft.count };
        rows = result.products;
      }
      const products = rows?.nodes.map(project) ?? [];
      state.pageInfo = rows?.pageInfo;
      state.catalog = { capabilities: { edit: false, publish: false, inventory: true, collections: true, variants: true }, connection: state.connection, async list() { return products; } };
    }
    state.connection.state = 'synced';
    state.connection.lastSyncedAt = new Date().toISOString();
    await createAdminClient().from('shopify_credentials').update({ last_read_at: state.connection.lastSyncedAt })
      .eq('website_id', options.website).eq('organization_id', options.organization).not('sealed_tokens', 'is', null);
  } catch (error) {
    state.connection.state = error instanceof ShopifyAccessError ? 'reconnect_required' : error instanceof ShopifyBusyError ? 'syncing' : 'sync_failed';
  }
  return state;
}
