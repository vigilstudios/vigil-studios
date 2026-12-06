'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { ValidationError, toActionError, type ActionResult } from '@/lib/vigil/auth/errors';
import { requireOrgContextOrThrow } from '@/lib/vigil/auth/session';
import { publishWorkspaceSelection } from '@/lib/vigil/products/publication';

const selection = z.array(z.string().regex(/^[0-9a-f-]+:[1-9][0-9]*$/i).transform(value => {
  const [id, revision] = value.split(':');
  return { id, revision: Number(revision) };
}).pipe(z.object({ id: z.uuid(), revision: z.number().int().positive() }))).max(500);

export async function publishWorkspaceCatalog(form: FormData): Promise<ActionResult<{ published: true }>> {
  try {
    const ctx = await requireOrgContextOrThrow();
    const selected = selection.parse(form.getAll('product'));
    if (new Set(selected.map(product => product.id)).size !== selected.length) throw new ValidationError('Choose each product once.');
    if (form.get('organization') !== ctx.organization.id) throw new ValidationError('You switched workspaces. Open Products again.');
    await publishWorkspaceSelection(await createClient(), createAdminClient(), ctx, {
      collectionId: z.uuid().parse(form.get('collection')),
      runtimeId: z.uuid().parse(form.get('runtime')),
      collectionRevision: z.coerce.number().int().positive().parse(form.get('revision')),
      selected,
    });
    revalidatePath('/dashboard/products', 'layout');
    return { ok: true, data: { published: true } };
  } catch (error) {
    return toActionError(error);
  }
}
