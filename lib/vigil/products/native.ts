import { draftRecordIds } from '@/lib/vigil/content/drafts';
import { contentPreviewUrl } from '@/lib/vigil/content/preview';
import { payloadSchemas, type ContentRecord } from '@/lib/vigil/content/contract';
import { productHref, type CatalogProduct, type CatalogProvider } from './contract';

export type NativeCollection = { id: string; label: string; records: ContentRecord[]; publishedRecords: ContentRecord[] };

export function nativeCatalog(collections: NativeCollection[], previews: Record<string, string>, writable: boolean): CatalogProvider {
  return {
    capabilities: { edit: writable, publish: writable, inventory: false, collections: true, variants: false },
    connection: { provider: 'vigil', state: 'synced', lastSyncedAt: null },
    async list() {
      return collections.flatMap(collection => {
        const drafts = draftRecordIds(collection.records, collection.publishedRecords);
        return collection.records.flatMap((record): CatalogProduct[] => {
          const parsed = payloadSchemas.products.safeParse(record.data);
          if (!parsed.success) return [];
          const { title, description, category, priceLabel, media } = parsed.data;
          const first = media[0];
          return [{
            id: record.id, collectionId: collection.id, title, description, category, priceLabel,
            status: record.deleted ? 'archived' : drafts.has(record.id) ? 'draft' : 'published',
            href: productHref(collection.id, record.id),
            image: first ? contentPreviewUrl(previews, first.type === 'video' ? first.poster : first.src, first.type === 'video' ? first.posterId : first.id) || null : null,
          }];
        });
      });
    },
  };
}
