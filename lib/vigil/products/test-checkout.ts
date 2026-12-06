import 'server-only';

import Stripe from 'stripe';
import { z } from 'zod';
import { ForbiddenError, NotFoundError, ValidationError } from '@/lib/vigil/auth/errors';
import { findExternalId, upsertProviderLink } from '@/lib/vigil/services/provider-links';
import type { DbClient } from '@/lib/vigil/types';

const apiVersion = '2026-11-18.endive';
const merchantRef = 'product_test_account';
const sessionRef = 'product_test_checkout';
const merchantId = z.string().regex(/^acct_[a-zA-Z0-9]+$/);
const sessionId = z.string().regex(/^cs_test_[a-zA-Z0-9]+$/);
const checkoutSession = z.object({
  id: sessionId,
  livemode: z.literal(false),
  url: z.string().nullable(),
});
const testOrder = z.object({
  id: z.uuid(),
  title: z.string().min(1).max(160),
  subtotal_cents: z.number().int(),
  shipping_cents: z.number().int(),
  paid_at: z.string().nullable(),
});

export function productTestConfig() {
  if (process.env.VIGIL_PRODUCT_TEST_ENABLED !== 'true') return null;
  const key = process.env.VIGIL_PRODUCT_TEST_STRIPE_KEY ?? '';
  const webhookSecret = process.env.VIGIL_PRODUCT_TEST_WEBHOOK_SECRET ?? '';
  const configuredOrigin = process.env.VIGIL_PRODUCT_TEST_ORIGIN ?? '';
  if (!/^(sk|rk)_test_\w+$/.test(key) || !/^whsec_\w+$/.test(webhookSecret)) return null;
  const origin = URL.parse(configuredOrigin);
  if (!origin || origin.origin !== configuredOrigin || origin.username || origin.password
    || !(origin.protocol === 'https:' || (origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname)))) return null;
  return { key, webhookSecret, origin: origin.origin };
}

export function productTestStripe(config: NonNullable<ReturnType<typeof productTestConfig>>) {
  return new Stripe(config.key, { maxNetworkRetries: 1, timeout: 15_000 });
}

function stripeRedirect(raw: string | null, ...hosts: string[]) {
  const url = raw ? URL.parse(raw) : null;
  if (url?.protocol !== 'https:' || !hosts.includes(url.host) || url.username || url.password) {
    throw new ValidationError('Stripe did not return a valid test link.');
  }
  return url.toString();
}

export async function linkedTestMerchant(admin: DbClient, organization: string) {
  const value = await findExternalId(admin, { provider: 'stripe', resourceKind: merchantRef,
    entityType: 'organization', entityId: organization });
  return value ? merchantId.parse(value) : null;
}

export async function testMerchantReady(stripe: Stripe, account: string) {
  const include = new URLSearchParams({ 'include[0]': 'configuration.merchant' });
  const result = await stripe.rawRequest('GET', `/v2/core/accounts/${merchantId.parse(account)}?${include}`, undefined, { apiVersion });
  const schema = z.object({ livemode: z.literal(false), configuration: z.object({
    merchant: z.object({ capabilities: z.object({ card_payments: z.object({ status: z.string() }) }) }),
  }) });
  return schema.safeParse(result).data?.configuration.merchant.capabilities.card_payments.status === 'active';
}

export async function productTestOnboarding(admin: DbClient, stripe: Stripe, input: {
  organization: string; name: string; email: string; returnUrl: string;
}) {
  let account = await linkedTestMerchant(admin, input.organization);
  if (!account) {
    const created = await stripe.rawRequest('POST', '/v2/core/accounts', {
      display_name: input.name,
      contact_email: input.email,
      dashboard: 'full',
      identity: { country: 'us' },
      defaults: { responsibilities: { fees_collector: 'stripe', losses_collector: 'stripe' } },
      configuration: { merchant: { capabilities: { card_payments: { requested: true } } } },
    }, { apiVersion, idempotencyKey: `vigil-product-test-account-${input.organization}` });
    account = z.object({ id: merchantId, livemode: z.literal(false) }).parse(created).id;
    await upsertProviderLink(admin, { provider: 'stripe', resourceKind: merchantRef, entityType: 'organization',
      entityId: input.organization, externalId: account });
  }
  const link = await stripe.rawRequest('POST', '/v2/core/account_links', {
    account,
    use_case: { type: 'account_onboarding', account_onboarding: {
      return_url: input.returnUrl, refresh_url: input.returnUrl,
    } },
  }, { apiVersion });
  return stripeRedirect(z.object({ livemode: z.literal(false), url: z.string() }).parse(link).url,
    'connect.stripe.com', 'accounts.stripe.com');
}

export async function startProductTestCheckout(admin: DbClient, stripe: Stripe, input: {
  order: string; organization: string; website: string; product: string; actor: string;
  successUrl: string; cancelUrl: string;
}) {
  const account = await linkedTestMerchant(admin, input.organization);
  if (!account || !await testMerchantReady(stripe, account)) {
    throw new ValidationError('Finish Stripe test onboarding before trying checkout.');
  }
  const { data, error } = await admin.rpc('prepare_product_test_order', {
    p_order: input.order, p_organization: input.organization, p_website: input.website, p_product: input.product, p_actor: input.actor,
  });
  if (error?.code === '42501') throw new ForbiddenError();
  if (error?.code === '22023' || error?.code === '23514') {
    throw new ValidationError('Publish the product with a USD price of at least $0.50 and set a compatible shipping rate.');
  }
  if (error) throw error;
  const order = testOrder.parse(data);
  if (order.paid_at) throw new ValidationError('This test order is already paid.');
  const options = { apiVersion, stripeAccount: account };
  const existing = await findExternalId(admin, { provider: 'stripe', resourceKind: sessionRef,
    entityType: 'product_test_order', entityId: order.id });
  const result = existing
    ? await stripe.rawRequest('GET', `/v1/checkout/sessions/${sessionId.parse(existing)}`, undefined, options)
    : await stripe.rawRequest('POST', '/v1/checkout/sessions', {
      mode: 'payment',
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      shipping_address_collection: { allowed_countries: ['US'] },
      shipping_options: [{ shipping_rate_data: {
        display_name: 'Domestic shipping',
        type: 'fixed_amount',
        fixed_amount: { currency: 'usd', amount: order.shipping_cents },
      } }],
      line_items: [{ quantity: 1, price_data: {
        currency: 'usd', unit_amount: order.subtotal_cents, product_data: { name: order.title },
      } }],
      adaptive_pricing: { enabled: false },
      integration_identifier: 'vigil-product-test-eqlmfujr',
      metadata: { vigil_product_test_order: order.id },
    }, { ...options, idempotencyKey: `vigil-product-test-session-${order.id}` });
  const session = checkoutSession.parse(result);
  const url = stripeRedirect(session.url, 'checkout.stripe.com');
  if (!existing) await upsertProviderLink(admin, { provider: 'stripe', resourceKind: sessionRef, entityType: 'product_test_order',
    entityId: order.id, externalId: session.id, metadata: { account } });
  return url;
}

const paidTestSession = z.object({
  id: sessionId, livemode: z.literal(false), mode: z.literal('payment'),
  currency: z.literal('usd'), payment_status: z.literal('paid'),
  amount_subtotal: z.number().int().nonnegative(),
  amount_total: z.number().int().nonnegative(),
  total_details: z.object({ amount_shipping: z.number().int().nonnegative() }),
  collected_information: z.object({ shipping_details: z.object({ address: z.object({ country: z.literal('US') }) }) }),
  metadata: z.object({ vigil_product_test_order: z.uuid() }),
});

export async function receiveProductTestPayment(admin: DbClient, stripe: Stripe, event: Stripe.Event) {
  if (event.livemode !== false || (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded')) return false;
  const account = merchantId.safeParse(event.account).data;
  const id = sessionId.safeParse(event.data.object.id).data;
  if (!account || !id) return false;
  const { data: link, error: linkError } = await admin.from('provider_links').select('entity_id,metadata')
    .eq('provider', 'stripe').eq('resource_kind', sessionRef).eq('entity_type', 'product_test_order')
    .eq('external_id', id).maybeSingle();
  if (linkError) throw linkError;
  if (!link || z.object({ account: merchantId }).safeParse(link.metadata).data?.account !== account) return false;

  const result = await stripe.rawRequest('GET', `/v1/checkout/sessions/${id}`, undefined, { apiVersion, stripeAccount: account });
  const session = paidTestSession.safeParse(result).data;
  if (!session || session.id !== id || session.metadata.vigil_product_test_order !== link.entity_id) return false;

  const { data, error } = await admin.rpc('settle_product_test_order', {
    p_order: link.entity_id, p_session: id, p_account: account, p_subtotal: session.amount_subtotal,
    p_shipping: session.total_details.amount_shipping, p_total: session.amount_total,
  });
  if (error) throw error;
  return data === true;
}

export async function requireTestCheckoutSite(client: DbClient, organization: string, website: string) {
  const { data: site, error } = await client.from('websites').select('id').eq('id', website)
    .eq('organization_id', organization).maybeSingle();
  if (error) throw error;
  if (!site) throw new NotFoundError();
  const { data, error: accessError } = await client.rpc('website_product_access', { p_website: website });
  if (accessError) throw accessError;
  if (!z.object({ commerce: z.literal(true), live: z.literal(true), edit: z.literal(true) }).safeParse(data).success) {
    throw new ForbiddenError('Test checkout requires a live Commerce Pro website.');
  }
}
