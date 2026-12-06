import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LayoutGrid, Store } from 'lucide-react';
import { DashboardHeading } from '@/components/vigil/DashboardHeading';
import { CommerceCatalog } from '@/components/vigil/CommerceCatalog';
import { ProductCatalog } from '@/components/vigil/ProductCatalog';
import { ProductsAccessWall } from '@/components/vigil/ProductsAccessWall';
import { WorkspaceProductCatalog } from '@/components/vigil/WorkspaceProductCatalog';
import { getOrgContext } from '@/lib/vigil/auth/session';
import { getProductWorkspace } from '@/lib/vigil/products/service';
import { productHref } from '@/lib/vigil/products/contract';
import { draftRecordIds } from '@/lib/vigil/content/drafts';
import { mediaPreviews } from '@/lib/vigil/content/media';
import { standaloneMediaPreviews } from '@/lib/vigil/content/preview';
import { createAdminClient } from '@/lib/supabase/admin';
import { nativeCatalog } from '@/lib/vigil/products/native';
import { workspaceCatalogAccess } from '@/lib/vigil/products/workspace';
import './products.css';

export const metadata = { title: 'Products' };

export default async function Products({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, params] = await Promise.all([getOrgContext(), searchParams]);
  if (!ctx) return <ProductsAccessWall mode="website" />;
  const access = await workspaceCatalogAccess(ctx.organization.id);
  if (!access.catalog && !ctx.staffRole) return <ProductsAccessWall />;
  const website = typeof params.website === 'string' ? params.website : undefined;
  const view = typeof params.view === 'string' ? params.view : undefined;
  const { site, sites, collections, allowed, canWrite } = await getProductWorkspace(website);
  if (website && !site) notFound();
  if (site && !site.products.catalog && !ctx.staffRole) return <ProductsAccessWall />;
  if (!site?.products.enabled) return <WorkspaceProductCatalog ctx={ctx} />;
  if (!allowed) return <ProductsAccessWall mode="launch" />;

  const productSites = sites.filter(candidate => candidate.products.enabled);
  const shopify = site?.products.commerce && site.products.live && !ctx.isImpersonating;
  const views = shopify ? ['overview', 'catalog', 'collections', 'shopify'] : ['overview', 'catalog', 'collections'];
  const activeView = view && views.includes(view) ? view : 'catalog';
  const catalogMode = activeView === 'catalog';
  const records = collections.flatMap(collection => collection.records);
  const catalogCollections = collections.map(collection => ({
    id: collection.id,
    label: collection.binding.label,
    count: collection.records.filter(record => !record.deleted).length,
  }));
  const published = collections.reduce((total, collection) => (
    total + (collection.publishedRecords ?? []).filter(record => !record.deleted).length
  ), 0);
  const drafts = collections.reduce((total, collection) => (
    total + draftRecordIds(collection.records, collection.publishedRecords ?? []).size
  ), 0);
  const stats = [
    ['Catalog products', catalogCollections.reduce((total, collection) => total + collection.count, 0)],
    ['Published products', published],
    ['Draft changes', drafts],
    ['Collections', collections.length],
  ] as const;
  const previews = catalogMode ? {
    ...await mediaPreviews(createAdminClient(), site.id, ctx.organization.id, records),
    ...standaloneMediaPreviews(collections.filter(collection => collection.binding.adapter === 'standalone')
      .flatMap(collection => collection.records), site),
  } : {};
  const provider = nativeCatalog(collections.map(collection => ({
    id: collection.id, label: collection.binding.label,
    records: collection.records, publishedRecords: collection.publishedRecords ?? [],
  })), previews, canWrite);
  const catalog = catalogMode ? await provider.list() : [];

  return <div className="products-hub">
    <DashboardHeading title="Products" description="Manage the products on your website."
      actions={<><span className="products-tier">{site.products.commerce ? 'Commerce Pro eligible' : 'Products Lite'}</span>
        {site.products.commerce && site.products.live && <Link className="lead-button" href={`/dashboard/products/checkout?website=${site.id}`}>Checkout setup</Link>}
        <Link className="lead-button" href="/dashboard/products/native">Vigil catalog</Link>
        <Link className="lead-button" href="/dashboard/products/publishing">Website publishing</Link></>} />
    {productSites.length > 1 && <form>
      <label>Website <select name="website" defaultValue={site?.id}>
        {productSites.map(candidate => <option value={candidate.id} key={candidate.id}>{candidate.name}</option>)}
      </select></label>
      <input type="hidden" name="view" value={activeView} />
      <button>Open</button>
    </form>}
    <nav className="products-tabs" aria-label="Products views">
      {views.map(tab => <Link aria-current={activeView === tab ? 'page' : undefined} key={tab}
        href={`/dashboard/products?website=${site.id}&view=${tab}`}>
        {tab[0].toUpperCase() + tab.slice(1)}
      </Link>)}
    </nav>
    {activeView === 'shopify' ? <CommerceCatalog website={site.id} organization={ctx.organization.id}
      manage={ctx.role === 'owner' || ctx.role === 'manager'} params={params} /> : activeView === 'overview' ? <>
      <section className="products-summary" aria-label="Catalog totals">
        {stats.map(([label, value]) => <div className="products-panel" key={label}><span>{label}</span><strong>{value}</strong></div>)}
      </section>
      <section className="products-panel"><h2>Your website catalog</h2>
        <p>Manage the product information, photos, and price labels shown on your website.</p>
        <Link href={`/dashboard/products?website=${site.id}`}>Open catalog →</Link>
      </section>
      {shopify && <section className="products-panel"><h2>Shopify connection</h2>
        <Link href={`/dashboard/products?website=${site.id}&view=shopify`}>Open Shopify catalog →</Link>
      </section>}
    </> : activeView === 'collections' ? <section className="products-collections">
      {collections.map((collection, index) => <Link className="products-panel" key={collection.id} href={productHref(collection.id)}>
        <h2>{collection.binding.label}</h2>
        <p>{catalogCollections[index].count} products · {collection.publishedRevision === null ? 'Not published' : 'Published collection'}</p>
      </Link>)}
    </section> : <div className="products-workspace">
      <ProductCatalog key={site.id} collections={catalogCollections} products={catalog} canWrite={provider.capabilities.edit} />
      <aside className="products-context" aria-label="Website catalog and collections">
        <section className="products-panel products-context-card dashboard-context-enter" key={site.id}>
          <h2><Store size={17} aria-hidden="true" /> Your website catalog</h2>
          <p className="products-context-site">{site.name}</p>
          <dl>
            <div><dt>Published products</dt><dd className="product-status" data-status="published">{published}</dd></div>
            <div><dt>Draft changes</dt><dd className="product-status" data-status="draft">{drafts}</dd></div>
          </dl>
        </section>
        {catalogCollections.length > 0 && <section className="products-panel products-context-card">
          <h2><LayoutGrid size={17} aria-hidden="true" /> Collections</h2>
          <ul>{catalogCollections.map(collection => <li key={collection.id}>
            <Link href={productHref(collection.id)}><span>{collection.label}</span><span>{collection.count} products</span></Link>
          </li>)}</ul>
        </section>}
      </aside>
    </div>}
    {site.products.legacy && <p className="products-note">Your existing catalog access has been preserved.</p>}
  </div>;
}
