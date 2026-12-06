'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ForbiddenError, ValidationError, toActionError, type ActionResult } from '@/lib/vigil/auth/errors';
import { requireOrgContextOrThrow } from '@/lib/vigil/auth/session';

const settings = z.object({
  website: z.uuid(),
  organization: z.uuid(),
  revision: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().max(2147483646)),
  amount: z.string().trim().regex(/^\d{1,6}(\.\d{1,2})?$/).transform(value => {
    const [dollars, cents = ''] = value.split('.');
    return Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  }),
});

export async function saveProductCheckoutShipping(form: FormData): Promise<ActionResult<{ revision: number }>> {
  try {
    const ctx = await requireOrgContextOrThrow();
    if (ctx.isImpersonating || !['owner', 'manager'].includes(ctx.role)) throw new ForbiddenError();
    const input = settings.safeParse(Object.fromEntries(form));
    if (!input.success) throw new ValidationError('Enter a shipping amount in USD with up to two decimal places.');
    const { website, organization, revision, amount } = input.data;
    if (organization !== ctx.organization.id) throw new ForbiddenError();
    const client = await createClient();
    const { data, error } = await client.rpc('save_product_checkout_shipping', {
      p_website: website,
      p_organization: organization,
      p_amount_cents: amount,
      p_revision: revision,
    });
    if (error?.code === 'PT409') throw new ValidationError('The shipping rate changed. Refresh before saving.');
    if (error?.code === '42501') throw new ForbiddenError('Checkout setup is unavailable for this website.');
    if (error || !data) throw new ValidationError('Could not save the shipping rate. Try again.');
    revalidatePath('/dashboard/products/checkout');
    return { ok: true, data: { revision: data } };
  } catch (error) {
    return toActionError(error);
  }
}
