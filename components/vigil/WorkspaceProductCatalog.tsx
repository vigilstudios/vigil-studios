import { Store } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { OrgContext } from '@/lib/vigil/auth/session';
import type { CatalogProduct } from '@/lib/vigil/products/contract';
import { canEditWorkspaceProducts, workspaceCatalogAccess, workspaceProductHref, workspaceProductPhoto, workspaceProducts } from '@/lib/vigil/products/workspace';
import { DashboardHeading } from './DashboardHeading';
import { ProductCatalog } from './ProductCatalog';
import { ProductsAccessWall } from './ProductsAccessWall';

export async function WorkspaceProductCatalog({ ctx }: { ctx: OrgContext }) {
  const access = await workspaceCatalogAccess(ctx.organization.id);
  if (!access.catalog) return <ProductsAccessWall />;
  const products = await workspaceProducts(await createClient(), ctx.organization.id);
  const rows = products.map((product): CatalogProduct => ({
    id: product.id, collectionId: ctx.organization.id, title: product.title,
    description: product.description, category: product.category, priceLabel: product.price_label,
    status: product.archived_at ? 'archived' : 'saved', href: workspaceProductHref(product.id),
    image: product.photo_path ? workspaceProductPhoto(product.id) : null,
  }));

  return <div className="products-hub">
    <DashboardHeading title="Products" description="Create and manage your Vigil catalog."
      actions={<Link href="/dashboard/products/publishing" className="lead-button">Website publishing</Link>} />
    <div className="products-workspace">
      <ProductCatalog collections={[]} products={rows} canWrite={access.edit && canEditWorkspaceProducts(ctx)} createHref={workspaceProductHref('new')} />
      <aside className="products-context" aria-label="Catalog owner">
        <section className="products-panel products-context-card">
          <h2><Store size={17} aria-hidden="true" /> Vigil catalog</h2>
          <p className="products-context-site">{ctx.organization.name}</p>
          <dl><div><dt>Saved products</dt><dd className="product-status" data-status="saved">{rows.filter(row => row.status === 'saved').length}</dd></div></dl>
          <p>Catalog changes are saved to your workspace.</p>
        </section>
      </aside>
    </div>
  </div>;
}
