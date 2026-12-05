import 'server-only';
import { z } from 'zod';
import type { DbClient } from '@/lib/vigil/types';
import { parseRecords, type ContentRecord } from '@/lib/vigil/content/contract';
import { mediaPreviews } from '@/lib/vigil/content/media';
import { createAdminClient } from '@/lib/supabase/admin';
import { contentPreviewUrl, standaloneMediaPreviews } from '@/lib/vigil/content/preview';

const inquiryProductSchema = z.object({
  collectionId: z.uuid(),
  productId: z.uuid(),
  title: z.string(),
  slug: z.string(),
  variantId: z.string().optional(),
  variantLabel: z.string().optional(),
});
type InquirySnapshot = z.infer<typeof inquiryProductSchema>;
type Reference = Pick<InquirySnapshot, 'collectionId' | 'productId'> & Partial<InquirySnapshot>;
export type SpotlightProduct = Reference & {
  title: string;
  image: string | null;
  count: number | null;
  available: boolean;
  historicalTitle?: string;
  bookingHref?: string;
};
const key = ({ collectionId, productId }: Reference) => `${collectionId}:${productId}`;

export async function getSpotlight(client: DbClient, org: string, since: string | null, metadata?: unknown): Promise<SpotlightProduct[]> {
  // Selected metadata comes from the authorized Lead Detail read.
  const selected = metadata !== undefined;
  const raw = metadata && typeof metadata === 'object' && 'products' in metadata ? metadata.products : [];
  const snapshots = Array.isArray(raw) ? raw.slice(0, 8).flatMap(item => {
    const parsed = inquiryProductSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  }) : [];
  if (selected && !snapshots.length) return [];

  const counts = await client.rpc('product_inquiry_counts', {
    p_org: org,
    ...(since ? { p_since: since } : {}),
    ...(selected ? { p_products: snapshots.map(({ collectionId, productId }) => ({ collectionId, productId })) } : {}),
  });
  const countMap = new Map(counts.data?.map(row => [key({ collectionId: row.collection_id, productId: row.product_id }), Number(row.inquiries)]));
  const references: Reference[] = selected ? snapshots : (counts.data ?? []).slice(0, 1).map(row => ({ collectionId: row.collection_id, productId: row.product_id }));
  if (!references.length) return [];

  // RLS limits current catalog and media access. Historical labels belong to
  // the inquiry and remain visible even after the catalog is unavailable.
  const ids = [...new Set(references.map(ref => ref.collectionId))];
  const { data } = await client.from('website_content_collections')
    .select('id,website_id,enabled,adapter,draft,published').eq('organization_id', org).eq('module', 'products').in('id', ids);
  const collections = new Map(data?.map(collection => [collection.id, {
    ...collection, draft: parseRecords('products', collection.draft), published: parseRecords('products', collection.published),
  }]));
  const items = references.map(ref => {
    const collection = collections.get(ref.collectionId);
    const draft = collection?.draft.find(record => record.id === ref.productId && !record.deleted);
    const published = collection?.published.find(record => record.id === ref.productId && !record.deleted);
    return { ref, collection, record: collection?.enabled && draft ? published ?? draft : undefined };
  });
  const sites = new Map<string, ContentRecord[]>();
  for (const { collection, record } of items) {
    if (!collection || !record) continue;
    const records = sites.get(collection.website_id) ?? [];
    records.push(record);
    sites.set(collection.website_id, records);
  }

  const [siteRows, media, links] = await Promise.all([
    sites.size ? client.from('websites').select('id,live_url,preview_url,status').eq('organization_id', org).in('id', [...sites.keys()]) : { data: [] },
    Promise.all([...sites].map(async ([id, records]) => {
      try { return [id, await mediaPreviews(createAdminClient(), id, org, records)] as const; }
      catch { return [id, {}] as const; }
    })),
    sites.size && process.env.VIGIL_BOOKINGS_ENABLED === 'true'
      ? client.from('product_booking_resources').select('collection_id,product_id,resource_id').eq('organization_id', org).in('collection_id', ids).in('product_id', [...new Set(references.map(ref => ref.productId))])
      : { data: [] },
  ]);
  const resourceIds = [...new Set(links.data?.map(row => row.resource_id) ?? [])];
  const active = resourceIds.length ? await client.from('booking_resources').select('id').eq('organization_id', org).eq('active', true).in('id', resourceIds) : { data: [] };
  const activeResources = new Set(active.data?.map(row => row.id));
  const bookings = new Map(links.data?.filter(row => activeResources.has(row.resource_id)).map(row => [key({ collectionId: row.collection_id, productId: row.product_id }), row.resource_id]));
  const previews = new Map(media);
  return items.flatMap(({ ref, collection, record }) => {
    const title = record?.data.title ?? ref.title;
    if (!title) return [];
    const site = siteRows.data?.find(row => row.id === collection?.website_id);
    const image = record && 'media' in record.data ? record.data.media[0] : undefined;
    const urls = { ...previews.get(collection?.website_id ?? ''), ...(record && site && collection?.adapter === 'standalone' ? standaloneMediaPreviews([record], site) : {}) };
    const booking = record && bookings.get(key(ref));
    return [{
      ...ref,
      title,
      historicalTitle: ref.title,
      image: image ? contentPreviewUrl(urls, image.type === 'video' ? image.poster : image.src, image.type === 'video' ? image.posterId : image.id) || null : null,
      count: counts.error ? null : countMap.get(key(ref)) ?? 0,
      available: Boolean(record),
      bookingHref: booking && collection ? `/dashboard/bookings?website=${collection.website_id}&resource=${booking}` : undefined,
    }];
  });
}
