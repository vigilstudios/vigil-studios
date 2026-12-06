import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import type { Database, Json } from '@/types/database.types';
import { makeCommerceSection } from '@/design-engine/preview/commerce-fixtures';
import { siteFromComposition } from '@/design-engine/site/model';
import { GET as renderWebsite } from '@/app/api/content/[websiteId]/runtime/[runtimeId]/[pageId]/route';
import { GET as readPublicPhoto } from '@/app/api/content/[websiteId]/media/[mediaId]/route';
import { ensureProfessionalBindings, saveCollection } from '../content/service';
import { publishWorkspaceSelection, workspacePublishingTargets } from '../products/publication';
import { workspaceProductPhotos } from '../products/workspace';

const { state } = vi.hoisted(() => ({ state: { admin: undefined as ReturnType<typeof createClient<Database>> | undefined } }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => state.admin }));

function checked<T extends { data: unknown; error: unknown }>(result: T): T['data'] {
  if (result.error) throw new Error(JSON.stringify(result.error));
  return result.data;
}

describe.skipIf(process.env.VIGIL_LEAD_PRODUCTS_E2E !== '1')('workspace products website publishing', () => {
  it('publishes selected products and photos while retaining the source design and unrelated website drafts', async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (url !== 'http://127.0.0.1:55731') throw new Error('Use the disposable Lead Products Supabase stack.');
    const admin = state.admin = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    const owner = createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
    const organization = randomUUID(), project = randomUUID(), website = randomUUID(), runtime = randomUUID(), product = randomUUID();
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
      const plan = checked(await admin.from('plans').select('id').eq('code', 'basic').single());
      if (!plan) throw new Error('Basic plan missing.');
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
