import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { requireOrgContextOrThrow } from '@/lib/vigil/auth/session';
import { workspaceProduct, workspaceProductPhotos } from '@/lib/vigil/products/workspace';

export async function GET(_request: Request, { params }: { params: Promise<{ productId: string }> }) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  try {
    const id = z.uuid().safeParse((await params).productId);
    if (!id.success) return new Response(null, { status: 404, headers });
    const ctx = await requireOrgContextOrThrow();
    const product = await workspaceProduct(await createClient(), ctx.organization.id, id.data);
    if (!product?.photo_path) return new Response(null, { status: 404, headers });
    const { data, error } = await createAdminClient().storage.from(workspaceProductPhotos).download(product.photo_path);
    if (error || !data) return new Response(null, { status: 404, headers });
    return new Response(data, { headers: { ...headers, 'Content-Type': 'image/webp' } });
  } catch {
    return new Response(null, { status: 404, headers });
  }
}
