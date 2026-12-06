import Link from 'next/link';
import Image from 'next/image';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { ActionForm } from '@/components/vigil/ActionControls';
import { DashboardHeading } from '@/components/vigil/DashboardHeading';
import { ProductsAccessWall } from '@/components/vigil/ProductsAccessWall';
import { requireOrgContext } from '@/lib/vigil/auth/session';
import { publishWorkspaceCatalog } from '@/lib/vigil/actions/workspace-publication';
import { canEditWorkspaceProducts, workspaceCatalogAccess, workspaceProductHref, workspaceProductPhoto, workspaceProducts } from '@/lib/vigil/products/workspace';
import { workspacePublicationLinks, workspacePublishingTargets } from '@/lib/vigil/products/publication';
import '../products.css';

export const metadata = { title: 'Website publishing' };

export default async function WebsitePublishingPage({ searchParams }: {
  searchParams: Promise<{ collection?: string | string[] }>;
}) {
  const [ctx, params, client] = await Promise.all([requireOrgContext('/dashboard/products/publishing'), searchParams, createClient()]);
  const organization = ctx.organization.id;
  const access = await workspaceCatalogAccess(organization);
  if (!access.catalog) return <ProductsAccessWall />;
  const targets = await workspacePublishingTargets(client, createAdminClient(), organization);
  const target = params.collection ? targets.find(item => item.collection.id === params.collection) : targets[0];
  const canPublish = access.edit && canEditWorkspaceProducts(ctx) && Boolean(target?.site.products.edit);
  const [products, links] = target ? await Promise.all([
    workspaceProducts(client, organization), workspacePublicationLinks(client, target.collection.id, organization),
  ]) : [[], []];
  const publicIds = new Set(target?.collection.publishedRecords?.filter(record => !record.deleted).map(record => record.id));
  const onWebsite = new Map(links.filter(link => publicIds.has(link.product_id))
    .map(link => [link.product_id, link.source_revision]));
  const items = products.filter(product => !product.archived_at || onWebsite.has(product.id));

  return <div className="products-hub products-publishing">
    <DashboardHeading title="Website publishing" description="Choose which products from your Vigil catalog appear on your website."
      actions={<Link href={workspaceProductHref()} className="lead-button">← Vigil catalog</Link>} />
    {targets.length === 0 ? <section className="products-panel">
      <h2>Connect a website product list</h2>
      <p>Publishing opens when an eligible live website has a product list connected in Vigil Lab.</p>
      <Link href="/dashboard/website">View your website</Link>
    </section> : <>
      {targets.length > 1 && <form className="products-destination" action="/dashboard/products/publishing">
        <label>Website section <select name="collection" defaultValue={target?.collection.id ?? ''}>
          <option value="" disabled>Choose a website section</option>
          {targets.map(item => <option key={item.collection.id} value={item.collection.id}>{item.label}</option>)}
        </select></label>
        <button type="submit">Open</button>
      </form>}
      {target ? <section className="products-panel">
        <h2>{target.label}</h2>
        <p>Check products to publish or update. Clear a published product to take it off this website.</p>
        {!canPublish && <p>An owner or manager with website catalog access can publish these products.</p>}
        {items.length ? <fieldset disabled={!canPublish}><ActionForm action={publishWorkspaceCatalog} submitLabel="Publish to website"
          resetOnSuccess={false} className="products-publish-form" key={`${target.collection.id}:${target.collection.revision}`}>
          <input type="hidden" name="organization" value={organization} />
          <input type="hidden" name="collection" value={target.collection.id} />
          <input type="hidden" name="revision" value={target.collection.revision} />
          <input type="hidden" name="runtime" value={target.runtime.id} />
          <fieldset>
            <legend>Vigil catalog products</legend>
            {items.map(product => <label className="products-publish-item" key={product.id}>
              <input type="checkbox" name="product" value={`${product.id}:${product.revision}`} defaultChecked={onWebsite.has(product.id)} />
              <span className="products-publish-name">
                {product.photo_path && <Image src={workspaceProductPhoto(product.id)} alt="" width={36} height={36} unoptimized />}
                <span><strong>{product.title}</strong>{product.category && <small>{product.category}</small>}</span>
              </span>
              <span>{product.archived_at ? 'Archived in Vigil' : !onWebsite.has(product.id) ? 'Saved' : onWebsite.get(product.id) === product.revision ? 'Published' : 'Update available'}</span>
            </label>)}
          </fieldset>
        </ActionForm></fieldset> : <p>Your Vigil catalog is empty. <Link href={workspaceProductHref('new')}>Add a product</Link> to publish it here.</p>}
      </section> : <p>Choose a website section to see its published products.</p>}
    </>}
  </div>;
}
