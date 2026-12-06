'use server';

import { redirect } from 'next/navigation';
import Stripe from 'stripe';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { ForbiddenError, ProviderError, toActionError, type ActionResult } from '@/lib/vigil/auth/errors';
import { requireOrgContextOrThrow } from '@/lib/vigil/auth/session';
import { enforceRateLimit, limitKey, RATE_LIMITS } from '@/lib/vigil/rate-limit';
import { productTestConfig, productTestOnboarding, productTestStripe, requireTestCheckoutSite, startProductTestCheckout } from '@/lib/vigil/products/test-checkout';

const fields = z.object({ website: z.uuid(), organization: z.uuid(), product: z.uuid().optional(), order: z.uuid().optional() })
  .refine(input => Boolean(input.product) === Boolean(input.order));

export async function runProductTestCheckout(form: FormData): Promise<ActionResult> {
  let destination: string;
  try {
    const config = productTestConfig();
    if (!config) throw new ForbiddenError('Test checkout is unavailable.');
    const ctx = await requireOrgContextOrThrow();
    const input = fields.parse(Object.fromEntries(form));
    if (ctx.isImpersonating || !['owner', 'manager'].includes(ctx.role)
      || ctx.organization.id !== input.organization) throw new ForbiddenError();
    await requireTestCheckoutSite(await createClient(), input.organization, input.website);
    await enforceRateLimit(limitKey('product-test-checkout', input.organization), RATE_LIMITS.checkoutIp, true);

    const admin = createAdminClient();
    const stripe = productTestStripe(config);
    const setupUrl = `${config.origin}/dashboard/products/checkout?website=${input.website}`;
    if (input.product && input.order) {
      destination = await startProductTestCheckout(admin, stripe, {
        order: input.order, organization: input.organization, website: input.website, product: input.product, actor: ctx.user.id,
        successUrl: `${config.origin}/dashboard/products/orders`, cancelUrl: setupUrl,
      });
    } else {
      destination = await productTestOnboarding(admin, stripe, {
        organization: input.organization, name: ctx.organization.name, email: ctx.profile.email, returnUrl: setupUrl,
      });
    }
  } catch (error) {
    if (error instanceof Stripe.errors.StripeError) {
      return toActionError(new ProviderError('stripe', 'Stripe could not continue the test checkout.'));
    }
    return toActionError(error);
  }
  redirect(destination);
}
