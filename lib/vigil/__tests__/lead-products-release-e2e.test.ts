/** Opt-in against the disposable Supabase stack. Only the external CAPTCHA verifier is substituted. */
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { afterAll, describe, expect, it, vi } from 'vitest';
import type { Database, Json } from '@/types/database.types';
import { handleContact } from '../contact/http';
import { makeCommerceSection } from '@/design-engine/preview/commerce-fixtures';
import { siteFromComposition } from '@/design-engine/site/model';
import { ensureProfessionalBindings, saveCollection } from '../content/service';
import { GET as runtimePage } from '@/app/api/content/[websiteId]/runtime/[runtimeId]/[pageId]/route';

const { state } = vi.hoisted(() => ({ state: { admin: undefined as ReturnType<typeof createClient<Database>> | undefined } }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => state.admin }));
const org = randomUUID(), project = randomUUID(), website = randomUUID(), runtime = randomUUID();
const origin = 'https://lead-products-fixture.example.com';
let actor: string | undefined;

function checked<T extends { data: unknown; error: unknown }>(result: T): T['data'] {
  if (result.error) throw new Error(JSON.stringify(result.error));
  return result.data;
}

describe.skipIf(process.env.VIGIL_LEAD_PRODUCTS_E2E !== '1')('real published product → contact capture → user-scoped inbox', () => {
  afterAll(async () => {
    if (!state.admin) return;
    const admin = state.admin;
    // Delete only records created by this run.
    for (const table of ['provisioning_jobs', 'lead_events', 'lead_notifications', 'leads', 'website_contact_settings', 'subscriptions'] as const)
      checked(await admin.from(table).delete().eq('organization_id', org));
    checked(await admin.from('websites').delete().eq('id', website));
    checked(await admin.from('projects').delete().eq('id', project));
    checked(await admin.from('organizations').delete().eq('id', org));
    if (actor) checked(await admin.auth.admin.deleteUser(actor));
    vi.unstubAllEnvs();
  }, 30_000);

  it('persists a shopper-selected variant and keeps general and rejected inquiries separate', async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (url !== 'http://127.0.0.1:55731') throw new Error('Use the disposable Lead Products Supabase stack.');
    const admin = state.admin = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    const owner = createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
    const email = `lead-release-${org}@example.test`, password = randomUUID() + randomUUID();
    actor = checked(await admin.auth.admin.createUser({ email, password, email_confirm: true })).user?.id;
    if (!actor) throw new Error('Fixture owner not created.');
    checked(await admin.from('organizations').insert({ id: org, name: 'QA Catalog', slug: `lead-release-${org}` }));
    checked(await admin.from('organization_members').insert({ organization_id: org, user_id: actor, role: 'owner', status: 'active' }));
    checked(await admin.from('projects').insert({ id: project, organization_id: org, name: 'QA Catalog', kind: 'professional', status: 'launched' }));
    checked(await admin.from('websites').insert({ id: website, organization_id: org, project_id: project, name: 'QA Catalog', status: 'live', live_url: origin }));
    const plan = checked(await admin.from('plans').select('id').eq('code', 'care').single());
    if (!plan) throw new Error('Care plan is missing.');
    checked(await admin.from('subscriptions').insert({ organization_id: org, website_id: website, plan_id: plan.id, status: 'active' }));
    checked(await admin.from('website_contact_settings').upsert({ organization_id: org, website_id: website, enabled: true, notification_email: 'qa@example.test', allowed_origins: [origin] }));

    const section = makeCommerceSection('commerce.option-atelier', 'atelier', 'audio');
    if (section.component !== 'commerce.option-atelier') throw Error('Missing option fixture.');
    const site = siteFromComposition({
      id: 'catalog', label: 'QA Catalog',
      site: { brand: { theme: 'neutral' }, typography: 'neo-grotesk', artDirection: 'precision', motion: 'restrained', icons: { id: 'core', strokeWidth: 1.5 } },
      sections: [section],
    });
    const collections = await ensureProfessionalBindings(admin, website, org, site);
    const catalog = collections.find(row => row.binding.module === 'products');
    if (!catalog) throw new Error('Product collection missing.');
    checked(await admin.from('website_content_runtimes').insert({
      id: runtime, website_id: website, organization_id: org, site_definition: site as unknown as Json,
      engine_version: 'v1-local-release', binding_keys: collections.map(row => row.binding.key),
    }));
    const initial = await saveCollection(admin, org, actor, catalog.id, catalog.revision, catalog.records, 'publish');
    const productId = catalog.records[0].id, variantId = section.content.variants[0].id;
    const ref = { collectionId: catalog.id, productId, variantId };
    vi.stubEnv('VIGIL_PRODUCT_INQUIRIES_ENABLED', 'true');
    const readPage = () => runtimePage(new Request(`http://127.0.0.1/${runtime}`), {
      params: Promise.resolve({ websiteId: website, runtimeId: runtime, pageId: site.pages[0].id }),
    });
    const page = await readPage();
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(html).toContain('vigil-product-inquiry');
    expect(html).toContain('Ask about');
    expect(html).toContain(productId);

    const submit = (submissionId: string, product?: typeof ref) => handleContact(new Request('http://127.0.0.1/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({
        submissionId, name: 'Local visitor', email: 'local-visitor@example.test',
        captchaToken: 'local-verification-fixture', message: 'Stock and availability question', sourcePage: origin + '/shop',
        ...(product ? { products: [product], productRuntimeId: runtime } : {}),
      }),
    }), website, {
      admin: () => admin,
      secret: () => 'release-fixture-secret',
      siteKey: () => 'release-fixture-site-key',
      verify: async token => token === 'local-verification-fixture',
    });
    const key = randomUUID();
    expect((await submit(key, ref)).status).toBe(202);
    expect((await submit(key, ref)).status).toBe(202);
    expect((await submit(randomUUID())).status).toBe(202);
    expect((await submit(randomUUID(), { ...ref, variantId: 'unavailable-selection' })).status).toBe(422);

    checked(await owner.auth.signInWithPassword({ email, password }));
    const inbox = checked(await owner.from('leads').select('id,submission_key,metadata').eq('organization_id', org));
    expect(inbox).toHaveLength(2);
    const linked = inbox?.find(row => row.submission_key === key);
    expect(linked?.metadata).toMatchObject({ products: [{ title: catalog.records[0].data.title, variantId, variantLabel: expect.any(String) }] });
    expect(inbox?.find(row => row.id !== linked?.id)?.metadata).not.toHaveProperty('products');
    expect(checked(await admin.from('provisioning_jobs').select('id').eq('idempotency_key', `lead.notify:${linked!.id}`))).toHaveLength(1);
    checked(await owner.rpc('add_lead_note', { p_lead: linked!.id, p_note: 'Follow up about available finishes.' }));
    checked(await owner.from('leads').update({ status: 'qualified', read_at: new Date().toISOString() }).eq('id', linked!.id));
    expect(checked(await owner.from('leads').select('status,read_at').eq('id', linked!.id).single())).toMatchObject({ status: 'qualified', read_at: expect.any(String) });
    expect(checked(await owner.from('lead_events').select('body').eq('lead_id', linked!.id).eq('kind', 'note'))).toEqual([{ body: 'Follow up about available finishes.' }]);

    const revisedTitle = 'Revised catalog fixture';
    const revised = catalog.records.map(record => record.id === productId
      ? { ...record, data: { ...record.data, title: revisedTitle } }
      : record);
    const draft = await saveCollection(owner, org, actor, catalog.id, initial.revision, revised, 'draft');
    expect(await (await readPage()).text()).not.toContain(revisedTitle);

    const published = await saveCollection(owner, org, actor, catalog.id, draft.revision, revised, 'publish');
    expect(await (await readPage()).text()).toContain(revisedTitle);
    expect(checked(await owner.from('leads').select('metadata').eq('id', linked!.id).single())?.metadata)
      .toMatchObject({ products: [{ title: catalog.records[0].data.title }] });

    await saveCollection(owner, org, actor, catalog.id, published.revision, revised, 'unpublish');
    const unpublished = await readPage();
    expect(unpublished.status).toBe(200);
    expect(await unpublished.text()).not.toContain(revisedTitle);
    expect((await submit(randomUUID(), ref)).status).toBe(422);
  }, 45_000);
});
