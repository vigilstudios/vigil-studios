import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { ForbiddenError, NotFoundError, ValidationError, VigilError, isVigilError } from '@/lib/vigil/auth/errors';
import { isSameOriginRequest } from '@/lib/vigil/auth/origin';
import { requireOrgContextOrThrow } from '@/lib/vigil/auth/session';
import { boundedImageForm, normalizeBlogImage } from '@/lib/vigil/blog/image-upload';
import { canEditWorkspaceProducts, workspaceCatalogAccess, workspaceProduct, workspaceProductPhotos } from '@/lib/vigil/products/workspace';
import { enforceRateLimit, limitKey, RATE_LIMITS } from '@/lib/vigil/rate-limit';

export const runtime = 'nodejs';

const fields = z.object({
  organization: z.uuid(),
  revision: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().max(2147483646)),
  title: z.string().trim().min(1, 'Enter a product name.').max(160),
  description: z.string().trim().max(4000),
  category: z.string().trim().max(100),
  price: z.string().trim().max(160),
  archive: z.enum(['true', 'false']),
  removePhoto: z.enum(['true', 'false']),
});
const headers = { 'Cache-Control': 'no-store' };

export async function POST(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    if (!request.headers.get('origin') || !isSameOriginRequest(request)) throw new ForbiddenError();
    const ctx = await requireOrgContextOrThrow();
    if (!canEditWorkspaceProducts(ctx) || !(await workspaceCatalogAccess(ctx.organization.id)).edit) throw new ForbiddenError();
    const id = z.uuid().safeParse((await params).productId);
    if (!id.success) throw new NotFoundError();

    const form = await boundedImageForm(request);
    const input = fields.safeParse(Object.fromEntries(form));
    if (!input.success) throw new ValidationError('Enter a product name and check the length of the other fields.');
    const { revision, title, description, category, price, archive, removePhoto } = input.data;
    const organization = ctx.organization.id;
    if (input.data.organization !== organization) throw new VigilError('workspace_changed', 'You switched workspaces. Open Products again.', 409);
    const client = await createClient();
    const previous = await workspaceProduct(client, organization, id.data);
    if (revision && !previous) throw new NotFoundError();
    if (revision !== (previous?.revision ?? 0)) throw new VigilError('conflict', 'This product changed. Reload it before saving.', 409);

    const admin = createAdminClient();
    const bucket = admin.storage.from(workspaceProductPhotos);
    const image = form.get('image');
    let path = removePhoto === 'true' ? null : previous?.photo_path ?? null;
    let bytes = path ? previous?.photo_bytes ?? 0 : 0;
    let uploadedPath: string | undefined;
    if (image instanceof File && image.size) {
      await enforceRateLimit(limitKey('workspace-catalog-photos', organization), RATE_LIMITS.filesOrg, true);
      const normalized = await normalizeBlogImage(image);
      uploadedPath = `${organization}/${id.data}/${randomUUID()}.webp`;
      const { error } = await bucket.upload(uploadedPath, normalized.data, { contentType: 'image/webp', upsert: false });
      if (error) throw new VigilError('upload', 'The photo could not be saved. Try again.', 503);
      path = uploadedPath;
      bytes = normalized.data.length;
    }

    const { data: nextRevision, error } = await admin.rpc('save_workspace_product', {
      p_organization: organization, p_actor: ctx.user.id, p_id: id.data,
      p_revision: revision, p_title: title, p_description: description, p_category: category,
      p_price_label: price, p_archived: archive === 'true', ...(path ? { p_photo_path: path, p_photo_bytes: bytes } : {}),
    });
    if (error || !nextRevision) {
      // Delete only after a definite database rejection. An interrupted response
      // can still mean the database committed the object reference.
      if (uploadedPath && error?.code && /^[0-9A-Z]{5}$/.test(error.code)) await bucket.remove([uploadedPath]);
      if (error?.code === 'PT409') throw new VigilError('conflict', 'This product changed. Reload it before saving.', 409);
      if (error?.code === '42501') throw new ForbiddenError();
      if (error?.code === 'PT422') throw new ValidationError('This photo exceeds your workspace file allowance.');
      throw new VigilError('catalog_save', 'Could not save the product. Try again.', 503);
    }
    if (previous?.photo_path && previous.photo_path !== path) await bucket.remove([previous.photo_path]);
    return Response.json({ revision: nextRevision }, { headers });
  } catch (error) {
    return Response.json({ error: isVigilError(error) ? error.message : 'Could not save the product. Try again.' },
      { status: isVigilError(error) ? error.status : 503, headers });
  }
}
