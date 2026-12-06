export type ProductAccess = {
  enabled: boolean;
  catalog: boolean;
  native: boolean;
  edit: boolean;
  commerce: boolean;
  inventory: boolean;
  orders: boolean;
  virtue: boolean;
  legacy: boolean;
  live: boolean;
};
export const noProductAccess: ProductAccess = {
  enabled: false, catalog: false, native: false, edit: false, commerce: false, inventory: false,
  orders: false, virtue: false, legacy: false, live: false,
};

export type CatalogProduct = {
  id: string;
  collectionId: string;
  title: string;
  description: string;
  category: string;
  priceLabel: string;
  status: 'draft' | 'published' | 'saved' | 'archived';
  image: string | null;
  href: string;
  sku?: string | null;
  inventory?: number | null;
  variants?: number;
  updatedAt?: string;
};
export type CatalogConnection = {
  provider: 'vigil' | 'shopify';
  state: 'synced' | 'syncing' | 'sync_failed' | 'reconnect_required';
  lastSyncedAt: string | null;
};
export type CatalogCapabilities = { edit: boolean; publish: boolean; inventory: boolean; collections: boolean; variants: boolean };
export interface CatalogProvider {
  capabilities: CatalogCapabilities;
  connection: CatalogConnection;
  list(): Promise<CatalogProduct[]>;
}
export function productHref(collection: string, id?: string) {
  return `/dashboard/products/${collection}${id ? `/${id}` : ''}`;
}
