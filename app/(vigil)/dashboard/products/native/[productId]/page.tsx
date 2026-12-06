import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { DashboardHeading } from '@/components/vigil/DashboardHeading';
import { ProductsAccessWall } from '@/components/vigil/ProductsAccessWall';
import { WorkspaceProductEditor, type WorkspaceProductInput } from '@/components/vigil/WorkspaceProductEditor';
import { createClient } from '@/lib/supabase/server';
import { requireOrgContext } from '@/lib/vigil/auth/session';
import { canEditWorkspaceProducts, workspaceCatalogAccess, workspaceProduct, workspaceProductHref, workspaceProductPhoto } from '@/lib/vigil/products/workspace';
import '../../products.css';
import '@/components/vigil/lead-hub.css';

export default async function WorkspaceProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const ctx = await requireOrgContext('/dashboard/products/native');
  const { productId } = await params;
  const access = await workspaceCatalogAccess(ctx.organization.id);
  if (!access.catalog) return <ProductsAccessWall />;
  const canWrite = access.edit && canEditWorkspaceProducts(ctx);
  let product: WorkspaceProductInput;
  if (productId === 'new') {
    if (!canWrite) notFound();
    product = { id: randomUUID(), revision: 0, title: '', description: '', category: '', price: '', archived: false };
  } else {
    const id = z.uuid().safeParse(productId);
    if (!id.success) notFound();
    const row = await workspaceProduct(await createClient(), ctx.organization.id, id.data);
    if (!row) notFound();
    product = { id: row.id, revision: row.revision, title: row.title, description: row.description,
      category: row.category, price: row.price_label, archived: Boolean(row.archived_at),
      photo: row.photo_path ? `${workspaceProductPhoto(row.id)}?revision=${row.revision}` : undefined };
  }

  return <div className="products-hub">
    <DashboardHeading title={product.revision ? product.title : 'Add product'}
      actions={<Link href={workspaceProductHref()} className="lead-button">← Vigil catalog</Link>} />
    <WorkspaceProductEditor key={product.id} product={product} organization={ctx.organization.id} canWrite={canWrite} />
  </div>;
}
