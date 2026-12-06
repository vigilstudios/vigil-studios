import 'server-only';

import { parseSiteDefinition } from '@/design-engine/site/persistence';
import { resolveRoutes } from '@/design-engine/site/routes';
import { moneySchema } from '@/design-engine/commerce/types';
import { collectionCapabilities } from '@/design-engine/content/settings';
import { sectionSchemas } from '@/design-engine/composition/schemas';
import type { DbClient } from '@/lib/vigil/types';
import type { Json } from '@/types/database.types';
import type { OrgContext } from '@/lib/vigil/auth/session';
import { ForbiddenError, ValidationError } from '@/lib/vigil/auth/errors';
import { contentCollections } from '@/lib/vigil/content/service';
import { payloadSchemas, publicationIssues, type ContentRecord } from '@/lib/vigil/content/contract';
import { applyBindings, configForPublished, discoverBindings } from '@/lib/vigil/content/professional';
import { publicRecords } from '@/lib/vigil/content/media';
import { productSites } from './service';
import { canEditWorkspaceProducts } from './workspace';
import { publishProductPhoto } from './publication-media';

export async function workspacePublishingTargets(client: DbClient, admin: DbClient, organization: string) {
  const sites = (await productSites(client, organization)).filter(site => site.products.live && site.products.native);
  const targets = await Promise.all(sites.map(async site => {
    const [collections, { data: runtime, error }, delivery] = await Promise.all([
      contentCollections(client, site.id, organization),
      admin.from('website_content_runtimes').select('id,site_definition,binding_keys')
        .eq('website_id', site.id).eq('organization_id', organization)
        .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle(),
      admin.rpc('website_content_delivery', { p_website: site.id, p_review: false }),
    ]);
    if (error || delivery.error) throw error ?? delivery.error;
    if (!runtime || !delivery.data) return [];
    let document;
    try { document = parseSiteDefinition(runtime.site_definition); } catch { return []; }
    const bindings = discoverBindings(document, site.id);
    return collections.flatMap(collection => {
      if (collection.binding.module !== 'products' || collection.binding.adapter !== 'professional'
        || collection.config.deliveryPending || collection.config.singleton || collection.config.featuredSlotBudget
        || !runtime.binding_keys.includes(collection.binding.key)) return [];
      const binding = bindings.find(candidate => candidate.binding.key === collection.binding.key);
      if (!binding || binding.config.singleton || binding.config.featuredSlotBudget || !binding.records.length) return [];
      const page = document.pages.find(candidate => candidate.id === binding.binding.pageId);
      const section = page?.sections.find(candidate => candidate.id === binding.binding.sectionId);
      const mode = section?.contentHub?.[binding.binding.field]?.mode;
      if (section?.component !== 'commerce.catalog-ledger' || mode === 'selected' || mode === 'featured') return [];
      const capacity = collectionCapabilities(section.component, sectionSchemas[section.component])
        .find(candidate => candidate.field === binding.binding.field)?.maximum;
      if (!capacity) return [];
      return [{ site, collection, collections, runtime, document, binding, capacity, label: `${site.name} · ${section.content.title}` }];
    });
  }));
  return targets.flat();
}

export async function workspacePublicationLinks(client: DbClient, collection: string, organization: string) {
  const { data, error } = await client.from('workspace_product_publications').select('product_id,source_revision')
    .eq('collection_id', collection).eq('organization_id', organization);
  if (error) throw error;
  return data;
}

type Selection = { id: string; revision: number };

/** Replace only records managed by the workspace selection, preserving the order of legacy entries. */
function mergeWorkspaceRecords(existing: ContentRecord[], linked: Set<string>, selected: ContentRecord[]) {
  const pending = new Map(selected.map(record => [record.id, record]));
  const rows = existing.flatMap(record => {
    const replacement = pending.get(record.id);
    if (!replacement) return linked.has(record.id) ? [] : [record];
    pending.delete(record.id);
    return [replacement];
  });
  return [...rows, ...pending.values()];
}

export async function publishWorkspaceSelection(client: DbClient, admin: DbClient, ctx: OrgContext, input: {
  collectionId: string; collectionRevision: number; runtimeId: string; selected: Selection[];
}) {
  if (!canEditWorkspaceProducts(ctx)) throw new ForbiddenError();
  const organization = ctx.organization.id;
  const target = (await workspacePublishingTargets(client, admin, organization))
    .find(candidate => candidate.collection.id === input.collectionId);
  if (!target?.site.products.edit) throw new ForbiddenError('Choose a live website with a connected product list.');
  const { collection, runtime, document, binding } = target;
  if (input.collectionRevision !== collection.revision || input.runtimeId !== runtime.id) {
    throw new ValidationError('The website catalog changed. Reload before publishing.');
  }
  const published = collection.publishedRevision === null ? binding.records : collection.publishedRecords ?? [];
  const links = await workspacePublicationLinks(client, collection.id, organization);
  const linkedIds = new Set(links.map(link => link.product_id));
  if (!input.selected.length && !linkedIds.size) throw new ValidationError('Choose a product to publish to this website.');
  const existingCount = published.filter(record => !record.deleted && !linkedIds.has(record.id)).length;
  if (existingCount + input.selected.length > target.capacity) {
    throw new ValidationError(`This website section fits ${target.capacity} products, including ${existingCount} existing website entries.`);
  }
  const databaseProducts = input.selected.length ? await client.from('workspace_products')
    .select('id,title,description,category,price_label,photo_path,photo_bytes,archived_at,revision')
    .eq('organization_id', organization).in('id', input.selected.map(product => product.id)) : { data: [], error: null };
  if (databaseProducts.error) throw databaseProducts.error;
  const products = new Map(databaseProducts.data.map(product => [product.id, product]));
  const previous = new Map(published.filter(record => !record.deleted).map(record => [record.id, record]));
  const owned = new Set([...published, ...collection.records].map(record => record.id));
  const requiresPrice = binding.records.some(record => 'priceLabel' in record.data && Boolean(record.data.priceLabel));
  const template = Object.values(binding.config.templates)[0];
  const prototype = template && typeof template.product === 'object' && template.product ? template.product as { price?: unknown } : template;
  const templatePrice = moneySchema.safeParse(prototype?.price);
  const currency = templatePrice.success ? templatePrice.data.currency : undefined;
  const symbol = currency && new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts().find(part => part.type === 'currency')?.value;
  const contactPage = document.pages.find(page => page.sections.some(section => section.component.startsWith('contact.')));
  const destination = resolveRoutes(document).get(contactPage?.id ?? binding.binding.pageId) ?? '/';

  const reviewed = input.selected.map(selection => {
    const product = products.get(selection.id);
    const old = previous.get(selection.id);
    if (!product || product.revision !== selection.revision || (product.archived_at && (!old || !linkedIds.has(product.id)))) {
      throw new ValidationError('A selected product changed. Reload before publishing.');
    }
    if (owned.has(product.id) && !linkedIds.has(product.id)) throw new ValidationError('A product address is already in use on this website.');
    if (!product.archived_at) {
      if (requiresPrice && !product.price_label.trim()) throw new ValidationError(`Add a price for ${product.title} before publishing to this section.`);
      const specified = product.price_label.trim().match(/^(?:from\s+)?([A-Za-z]{3}\b|[$€£¥])/i)?.[1];
      if (currency && specified && specified.toUpperCase() !== currency && specified !== symbol) {
        throw new ValidationError(`Use ${currency} for ${product.title} on this website.`);
      }
    }
    return { product, old };
  });

  const selected: ContentRecord[] = [];
  for (const { product, old } of reviewed) {
    if (product.archived_at && old) { selected.push(old); continue; }
    const media = await publishProductPhoto(client, admin, {
      collection: collection.id, website: target.site.id, organization,
    }, product, old && 'media' in old.data ? old.data.media[0] : undefined);
    selected.push({ id: product.id, slug: old?.slug ?? `product-${product.id}`, deleted: false, featured: false,
      data: payloadSchemas.products.parse({ title: product.title, description: product.description,
        category: product.category, priceLabel: product.price_label, providerRef: product.id, link: destination === '/' ? '' : destination, media }) });
  }
  const nextPublic = mergeWorkspaceRecords(published, linkedIds, selected);
  const nextDraft = mergeWorkspaceRecords(collection.records, linkedIds, selected);
  const issues = publicationIssues('products', nextPublic);
  if (issues.length) throw new ValidationError(issues[0]);
  try {
    applyBindings(document, target.collections.filter(row => row.binding.adapter === 'professional'
      && runtime.binding_keys.includes(row.binding.key) && (row.id === collection.id || row.publishedRevision !== null)).map(row => ({
      ...row, config: row.id === collection.id ? row.config : configForPublished(row.config),
      records: publicRecords(row.id === collection.id ? nextPublic : row.publishedRecords ?? [], target.site.id, row.id, false),
    })), true, 'published');
  } catch {
    throw new ValidationError('These products do not fit this website section. Check the photo, price and number of selected products.');
  }
  const { error } = await admin.rpc('publish_workspace_products', {
    p_collection: collection.id, p_expected: collection.revision, p_runtime: runtime.id,
    p_selected: input.selected, p_published: nextPublic as unknown as Json, p_draft: nextDraft as unknown as Json, p_actor: ctx.user.id,
  });
  if (error?.code === 'PT409') throw new ValidationError('The website catalog or selected products changed. Reload before publishing.');
  if (error?.code === '42501') throw new ForbiddenError();
  if (error) throw new ValidationError('Publishing could not finish. Check the collection and try again.');
}
