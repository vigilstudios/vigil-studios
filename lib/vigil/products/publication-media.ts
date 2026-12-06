import 'server-only';

import { createHash } from 'node:crypto';
import sharp from 'sharp';
import type { DbClient } from '@/lib/vigil/types';
import { ValidationError } from '@/lib/vigil/auth/errors';
import type { ContentMedia } from '@/lib/vigil/content/contract';
import { workspaceProductPhotos } from './workspace';

type SourcePhoto = { photo_path: string | null; photo_bytes: number; title: string };

/** Reuse the website's immutable media representation for each source image version. */
export async function publishProductPhoto(
  client: DbClient, admin: DbClient, target: { collection: string; website: string; organization: string },
  product: SourcePhoto, existing: ContentMedia | undefined,
): Promise<ContentMedia[]> {
  if (!product.photo_path) return [];
  const hash = createHash('sha256').update(`${target.website}:${product.photo_path}`).digest('hex');
  const id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  if (existing?.id === id) return [{ ...existing, alt: product.title }];

  const storage = admin.storage.from('content-media');
  const { data: source, error: sourceError } = await admin.storage.from(workspaceProductPhotos).download(product.photo_path);
  if (sourceError || !source || source.size !== product.photo_bytes) {
    throw new ValidationError(`The photo for ${product.title} could not be read. Reload the catalog and try again.`);
  }
  const bytes = Buffer.from(await source.arrayBuffer());
  const { width, height } = await sharp(bytes, { limitInputPixels: 25_000_000 }).metadata();
  let { data: asset, error } = await admin.from('project_assets').select('object_path,bucket_id,size_bytes')
    .eq('id', id).eq('organization_id', target.organization).maybeSingle();
  if (error) throw error;
  if (!asset) {
    const reserved = await client.rpc('reserve_content_media', {
      p_collection: target.collection, p_id: id, p_name: `${product.title}.webp`,
      p_type: 'image/webp', p_size: bytes.length,
    });
    if (reserved.error && reserved.error.code !== '23505') {
      if (reserved.error.code === '23514') throw new ValidationError('This website has reached its file-library allowance.');
      throw reserved.error;
    }
    ({ data: asset, error } = await admin.from('project_assets').select('object_path,bucket_id,size_bytes')
      .eq('id', id).eq('organization_id', target.organization).maybeSingle());
    if (error) throw error;
  }
  if (asset?.bucket_id !== 'content-media' || asset.size_bytes !== bytes.length) throw new ValidationError('Could not prepare the website photo.');

  const uploaded = await storage.upload(asset.object_path, bytes, { contentType: 'image/webp', upsert: false });
  if (uploaded.error) {
    const { data: info, error: failed } = await storage.info(asset.object_path);
    if (failed || Number(info?.size) !== bytes.length || info?.contentType !== 'image/webp') throw uploaded.error;
  }
  const { data: media, error: mediaError } = await admin.from('website_content_media').update({ ready: true })
    .eq('website_id', target.website).eq('organization_id', target.organization).eq('id', id).select('id').single();
  if (mediaError || !media) throw mediaError ?? new ValidationError('The website photo could not be registered.');
  return [{ id, type: 'image', src: '', alt: product.title, caption: '', width, height }];
}
