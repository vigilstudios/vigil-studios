import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';
import type { Database, Json } from '@/types/database.types';
import { makeCommerceSection } from '@/design-engine/preview/commerce-fixtures';
import { siteFromComposition } from '@/design-engine/site/model';
import { GET as renderWebsite } from '@/app/api/content/[websiteId]/runtime/[runtimeId]/[pageId]/route';
import { GET as readPublicPhoto } from '@/app/api/content/[websiteId]/media/[mediaId]/route';
import { ensureProfessionalBindings, saveCollection } from '../content/service';
import { publishWorkspaceSelection, workspacePublishingTargets } from '../products/publication';
import { workspaceProductPhotos } from '../products/workspace';
import { productTestOnboarding, startProductTestCheckout } from '../products/test-checkout';
import { POST as receiveTestWebhook } from '@/app/api/webhooks/stripe-products-test/route';

const { state } = vi.hoisted(() => ({ state: {
  admin: undefined as ReturnType<typeof createClient<Database>> | undefined,
  stripe: undefined as Stripe | undefined,
} }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => state.admin }));
vi.mock('@/lib/vigil/products/test-checkout', async importOriginal => ({
  ...await importOriginal<typeof import('../products/test-checkout')>(),
  productTestStripe: () => state.stripe,
}));

function checked<T extends { data: unknown; error: unknown }>(result: T): T['data'] {
  if (result.error) throw new Error(JSON.stringify(result.error));
  return result.data;
}

describe.skipIf(process.env.VIGIL_LEAD_PRODUCTS_E2E !== '1')('workspace products website publishing', () => {
  it('publishes a product, rehearses its first test order, and preserves unrelated website drafts', async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (url !== 'http://127.0.0.1:55731') throw new Error('Use the disposable Lead Products Supabase stack.');
    const admin = state.admin = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    const owner = createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
    const organization = randomUUID(), project = randomUUID(), website = randomUUID(), runtime = randomUUID(), product = randomUUID();
    const testOrderId = randomUUID();
    const sourcePath = `${organization}/${product}/${randomUUID()}.webp`;
    let actor: string | undefined;
    try {
      const email = `workspace-publication-${organization}@example.test`, password = randomUUID() + randomUUID();
      actor = checked(await admin.auth.admin.createUser({ email, password, email_confirm: true })).user?.id;
      if (!actor) throw new Error('Owner missing.');
      const user = checked(await owner.auth.signInWithPassword({ email, password })).user;
      const org = checked(await admin.from('organizations').insert({
        id: organization, name: 'Workspace catalog fixture', slug: `publication-${organization}`,
      }).select().single());
      const profile = checked(await admin.from('profiles').select('*').eq('id', actor).single());
      if (!user || !org || !profile) throw new Error('Owner workspace missing.');
      checked(await admin.from('organization_members').insert({ organization_id: organization, user_id: actor, role: 'owner' }));
      const ctx = { organization: org, user, profile, role: 'owner' as const, isImpersonating: false, staffRole: null, memberships: [] };
      checked(await admin.from('projects').insert({ id: project, organization_id: organization, name: org.name, kind: 'professional', status: 'launched' }));
      checked(await admin.from('websites').insert({ id: website, organization_id: organization, project_id: project, name: org.name, status: 'live', live_url: 'https://workspace-catalog.example.test' }));
      const plan = checked(await admin.from('plans').select('id').eq('code', 'care').single());
      if (!plan) throw new Error('Care plan missing.');
      checked(await admin.from('subscriptions').insert({ organization_id: organization, website_id: website, plan_id: plan.id, status: 'active' }));

      const section = makeCommerceSection('commerce.catalog-ledger', 'catalog');
      const site = siteFromComposition({ id: 'native-publishing', label: org.name,
        site: { brand: { theme: 'neutral' }, typography: 'neo-grotesk', artDirection: 'precision', motion: 'restrained', icons: { id: 'core', strokeWidth: 1.5 } },
        sections: [section],
      });
      const original = (await ensureProfessionalBindings(admin, website, organization, site)).find(row => row.binding.module === 'products');
      if (!original) throw new Error('Catalog fixture missing.');
      checked(await admin.from('website_content_runtimes').insert({ id: runtime, organization_id: organization,
        website_id: website, site_definition: site as unknown as Json, engine_version: 'v1-fixture', binding_keys: [original.binding.key],
      }));
      const draft = await saveCollection(owner, organization, actor, original.id, original.revision, original.records.map((record, index) => (
        index === 0 ? { ...record, data: { ...record.data, title: 'Private editor changes' } } : record
      )), 'draft');
      const bytes = await readFile('public/northline-arc-vessel.webp');
      checked(await admin.storage.from(workspaceProductPhotos).upload(sourcePath, bytes, { contentType: 'image/webp' }));
      checked(await admin.rpc('save_workspace_product', { p_organization: organization, p_actor: actor, p_id: product,
        p_revision: 0, p_title: 'Native Arc vessel', p_description: 'Hand-glazed ceramic vessel.', p_category: 'Ceramics',
        p_price_label: '$48', p_archived: false, p_photo_path: sourcePath, p_photo_bytes: bytes.length,
      }));

      const [target] = await workspacePublishingTargets(owner, admin, organization);
      expect(target?.collection.id).toBe(original.id);
      expect(target?.collection.revision).toBe(draft.revision);
      const input = { collectionId: original.id, collectionRevision: draft.revision, runtimeId: runtime, selected: [{ id: product, revision: 1 }] };
      await expect(publishWorkspaceSelection(owner, admin, ctx, { ...input, selected: [{ id: product, revision: 2 }] })).rejects.toThrow(/changed/i);
      await publishWorkspaceSelection(owner, admin, ctx, input);
      const getPage = () => renderWebsite(new Request('http://127.0.0.1/'), {
        params: Promise.resolve({ websiteId: website, runtimeId: runtime, pageId: site.pages[0].id }),
      });
      const response = await getPage();
      expect(response.status).toBe(200);
      const html = await response.text();
      expect(html).toContain('Native Arc vessel');
      expect(html).toContain(original.records[0].data.title);
      expect(html).not.toContain('Private editor changes');
      await rehearseCheckout(admin, owner, { organization, website, product, actor, order: testOrderId });
      const current = checked(await admin.from('website_content_collections').select('draft,published,revision').eq('id', original.id).single());
      expect(current?.draft).toEqual(expect.arrayContaining([expect.objectContaining({ data: expect.objectContaining({ title: 'Private editor changes' }) })]));
      const published = (current?.published as { id: string; data: { media: { id: string }[] } }[]).find(row => row.id === product);
      const mediaId = published!.data.media[0].id;
      const photo = () => readPublicPhoto(new Request(`http://127.0.0.1/?collection=${original.id}&record=${product}`), {
        params: Promise.resolve({ websiteId: website, mediaId }),
      });
      const redirect = await photo();
      expect(redirect.status).toBe(307);
      expect(Buffer.from(await (await fetch(redirect.headers.get('location')!)).arrayBuffer())).toEqual(bytes);
      checked(await admin.storage.from(workspaceProductPhotos).remove([sourcePath]));
      expect((await photo()).status).toBe(307);
      await expect(publishWorkspaceSelection(owner, admin, ctx, input)).rejects.toThrow(/changed/i);
      await publishWorkspaceSelection(owner, admin, ctx, { ...input, collectionRevision: current!.revision, selected: [] });
      expect(await (await getPage()).text()).not.toContain('Native Arc vessel');
      expect((await photo()).status).toBe(404);
      const afterRemoval = checked(await admin.from('website_content_collections').select('draft').eq('id', original.id).single());
      expect(afterRemoval?.draft).toEqual(expect.arrayContaining([expect.objectContaining({ data: expect.objectContaining({ title: 'Private editor changes' }) })]));
      expect(checked(await admin.from('workspace_products').select('title').eq('id', product).single())?.title).toBe('Native Arc vessel');
    } finally {
      checked(await admin.from('provider_links').delete().eq('provider', 'stripe').eq('resource_kind', 'product_test_checkout').eq('entity_id', testOrderId));
      checked(await admin.from('provider_links').delete().eq('provider', 'stripe').eq('resource_kind', 'product_test_account').eq('entity_id', organization));
      const assets = checked(await admin.from('project_assets').select('object_path').eq('organization_id', organization).eq('bucket_id', 'content-media')) ?? [];
      if (assets.length) checked(await admin.storage.from('content-media').remove(assets.map(asset => asset.object_path)));
      checked(await admin.storage.from(workspaceProductPhotos).remove([sourcePath]));
      checked(await admin.from('subscriptions').delete().eq('organization_id', organization));
      checked(await admin.from('websites').delete().eq('id', website));
      checked(await admin.from('projects').delete().eq('id', project));
      checked(await admin.from('organizations').delete().eq('id', organization));
      if (actor) checked(await admin.auth.admin.deleteUser(actor));
    }
  }, 45_000);
});

async function rehearseCheckout(admin: ReturnType<typeof createClient<Database>>, owner: ReturnType<typeof createClient<Database>>, input: {
  organization: string; website: string; product: string; actor: string; order: string;
}) {
  const secret = 'whsec_vigilproductsfixture';
  const origin = 'http://127.0.0.1:4187';
  const account = 'acct_testMerchant', session = 'cs_test_productcheckout';
  let capability = 'pending', paymentStatus = 'unpaid', country = 'US', total = 5595;
  const checkout = { id: session, livemode: false, url: 'https://checkout.stripe.com/c/pay/cs_test_productcheckout' };
  const requests: string[] = [];
  const sandboxFetch: typeof fetch = async (rawUrl, init) => {
    const url = new URL(String(rawUrl));
    const path = url.pathname;
    const method = init?.method;
    const headers = new Headers(init?.headers);
    expect(url.hostname).toBe('api.stripe.com');
    expect(headers.get('stripe-version')).toBe('2026-11-18.endive');
    requests.push(`${method} ${path}`);
    let response: object;
    if (method === 'POST' && path === '/v2/core/accounts') {
      expect(JSON.parse(String(init?.body))).toMatchObject({ dashboard: 'full', identity: { country: 'us' }, configuration: { merchant: {
        capabilities: { card_payments: { requested: true } },
      } } });
      expect(headers.get('idempotency-key')).toContain(input.organization);
      response = { id: account, livemode: false };
    } else if (method === 'POST' && path === '/v2/core/account_links') {
      expect(JSON.parse(String(init?.body))).toEqual({ account, use_case: { type: 'account_onboarding',
        account_onboarding: { return_url: origin, refresh_url: origin },
      } });
      response = { livemode: false, url: 'https://connect.stripe.com/setup/s/fixture' };
    } else if (method === 'GET' && path === `/v2/core/accounts/${account}`) {
      expect(url.searchParams.get('include[0]')).toBe('configuration.merchant');
      response = { livemode: false, configuration: { merchant: { capabilities: { card_payments: { status: capability } } } } };
    } else if (method === 'POST' && path === '/v1/checkout/sessions') {
      expect(headers.get('stripe-account')).toBe(account);
      expect(headers.get('idempotency-key')).toContain(input.order);
      expect(Object.fromEntries(new URLSearchParams(String(init?.body)))).toMatchObject({
        mode: 'payment', 'shipping_address_collection[allowed_countries][0]': 'US', 'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': '4800',
        'line_items[0][price_data][product_data][name]': 'Native Arc vessel',
        'shipping_options[0][shipping_rate_data][fixed_amount][currency]': 'usd',
        'shipping_options[0][shipping_rate_data][fixed_amount][amount]': '795',
      });
      response = checkout;
    } else if (method === 'GET' && path === `/v1/checkout/sessions/${session}`) {
      expect(headers.get('stripe-account')).toBe(account);
      response = { ...checkout, mode: 'payment', currency: 'usd', payment_status: paymentStatus,
        metadata: { vigil_product_test_order: input.order }, amount_subtotal: 4800, amount_total: total,
        total_details: { amount_shipping: 795 }, collected_information: { shipping_details: { address: { country } } },
      };
    } else throw new Error(`Unexpected Stripe request ${method} ${path}`);
    return Response.json(response, { headers: { 'request-id': 'req_vigilfixture' } });
  };
  const stripe = new Stripe('sk_test_vigilproductsfixture', {
    maxNetworkRetries: 0,
    httpClient: Stripe.createFetchHttpClient(sandboxFetch),
  });
  state.stripe = stripe;
  vi.stubEnv('VIGIL_PRODUCT_TEST_ENABLED', 'true');
  vi.stubEnv('VIGIL_PRODUCT_TEST_STRIPE_KEY', 'sk_test_vigilproductsfixture');
  vi.stubEnv('VIGIL_PRODUCT_TEST_WEBHOOK_SECRET', secret);
  vi.stubEnv('VIGIL_PRODUCT_TEST_ORIGIN', origin);
  try {
    expect(checked(await owner.rpc('save_product_checkout_shipping', { p_website: input.website,
      p_organization: input.organization, p_amount_cents: 795, p_revision: 0 }))).toBe(1);
    const onboarding = { organization: input.organization, name: 'Fixture store', email: 'store@example.test', returnUrl: origin };
    expect(await productTestOnboarding(admin, stripe, onboarding)).toBe('https://connect.stripe.com/setup/s/fixture');
    await productTestOnboarding(admin, stripe, onboarding);
    expect(requests.filter(request => request === 'POST /v2/core/accounts')).toHaveLength(1);
    const pay = { ...input, successUrl: origin + '/dashboard/products/orders', cancelUrl: origin + '/dashboard/products/checkout' };
    await expect(startProductTestCheckout(admin, stripe, pay)).rejects.toThrow(/finish stripe test onboarding/i);
    capability = 'active';

    // An unpublished edit cannot change what the storefront charges.
    checked(await admin.from('workspace_products').update({ price_label: '$70' }).eq('id', input.product));
    expect(await startProductTestCheckout(admin, stripe, pay)).toBe(checkout.url);
    checked(await owner.rpc('save_product_checkout_shipping', { p_website: input.website,
      p_organization: input.organization, p_amount_cents: 995, p_revision: 1 }));
    expect(await startProductTestCheckout(admin, stripe, pay)).toBe(checkout.url);
    expect(requests.filter(request => request === 'POST /v1/checkout/sessions')).toHaveLength(1);

    const webhook = (type = 'checkout.session.completed', merchant = account, valid = true) => {
      const payload = JSON.stringify({ id: `evt_${randomUUID()}`, type, livemode: false, account: merchant, data: { object: { id: session } } });
      const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: valid ? secret : 'whsec_wrong' });
      return receiveTestWebhook(new Request(origin, { method: 'POST', body: payload, headers: { 'stripe-signature': signature } }));
    };
    expect((await webhook(undefined, undefined, false)).status).toBe(400);
    expect(await (await webhook()).json()).toMatchObject({ recorded: false });
    paymentStatus = 'paid';
    expect(await (await webhook(undefined, 'acct_wrongMerchant')).json()).toMatchObject({ recorded: false });
    country = 'CA';
    expect(await (await webhook()).json()).toMatchObject({ recorded: false });
    country = 'US';
    total = 5596;
    expect(await (await webhook()).json()).toMatchObject({ recorded: false });
    total = 5595;
    const deliveries = await Promise.all([webhook(), webhook('checkout.session.async_payment_succeeded')]);
    for (const response of deliveries) expect(await response.json()).toMatchObject({ recorded: true });
    const rows = checked(await owner.from('product_test_orders').select('id,paid_at,subtotal_cents,shipping_cents').eq('id', input.order));
    expect(rows).toEqual([{ id: input.order, paid_at: expect.any(String), subtotal_cents: 4800, shipping_cents: 795 }]);
    await webhook();
    expect(checked(await owner.from('product_test_orders').select('paid_at').eq('id', input.order).single())?.paid_at).toBe(rows?.[0]?.paid_at);
    vi.stubEnv('VIGIL_PRODUCT_TEST_STRIPE_KEY', 'sk_live_vigilproductsfixture');
    expect((await webhook()).status).toBe(404);
  } finally {
    state.stripe = undefined;
    vi.unstubAllEnvs();
  }
}
