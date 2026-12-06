import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Truck } from 'lucide-react';
import { ActionForm } from '@/components/vigil/ActionControls';
import { DashboardHeading } from '@/components/vigil/DashboardHeading';
import { ProductsAccessWall } from '@/components/vigil/ProductsAccessWall';
import { ProductTestCheckout } from '@/components/vigil/ProductTestCheckout';
import { PremiumWall } from '@/components/vigil/PremiumWall';
import { inputClass, labelClass } from '@/components/vigil/ui';
import { createClient } from '@/lib/supabase/server';
import { requireOrgContext } from '@/lib/vigil/auth/session';
import { saveProductCheckoutShipping } from '@/lib/vigil/actions/product-checkout-shipping';
import { productSites } from '@/lib/vigil/products/service';
import { canEditWorkspaceProducts, workspaceCatalogAccess } from '@/lib/vigil/products/workspace';
import '../products.css';

export const metadata = { title: 'Checkout setup' };

export default async function ProductCheckoutSettings({ searchParams }: {
  searchParams: Promise<{ website?: string | string[] }>;
}) {
  const [ctx, client, params] = await Promise.all([
    requireOrgContext('/dashboard/products/checkout'), createClient(), searchParams,
  ]);
  const organization = ctx.organization.id;
  const access = await workspaceCatalogAccess(organization);
  if (!access.catalog) return <ProductsAccessWall />;
  const sites = await productSites(client, organization);
  const eligible = sites.filter(site => site.products.commerce && site.products.live);
  const selected = typeof params.website === 'string' ? params.website : undefined;
  if (selected && !sites.some(site => site.id === selected)) notFound();
  const site = selected ? eligible.find(site => site.id === selected) : eligible[0];
  if (!site) return (
    <div className="products-hub">
      <DashboardHeading title="Checkout setup" />
      <PremiumWall feature="Checkout setup" previewKind="products" planHint="Commerce Pro"
        description="Checkout setup is available on a live, product-enabled Professional or Custom Build website with Care or higher." />
    </div>
  );

  const { data: shipping, error } = await client.from('product_checkout_shipping')
    .select('amount_cents,revision').eq('organization_id', organization).eq('website_id', site.id).maybeSingle();
  if (error) throw error;
  const amount = shipping ? (shipping.amount_cents / 100).toFixed(2) : '';
  const canEdit = canEditWorkspaceProducts(ctx) && access.edit && site.products.edit;
  return (
    <div className="products-hub">
      <DashboardHeading title="Checkout setup" description={site.name}
        actions={<Link href={`/dashboard/products?website=${site.id}`} className="lead-button">Back to Products</Link>} />
      {eligible.length > 1 && (
        <form className="products-destination">
          <label>Website <select name="website" defaultValue={site.id}>
            {eligible.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select></label>
          <button type="submit">Open</button>
        </form>
      )}
      <section className="products-panel products-context-card max-w-xl">
        <h2><Truck size={17} aria-hidden="true" /> Domestic shipping</h2>
        <p>Set one flat shipping rate per online order in the United States.</p>
        {canEdit ? (
          <ActionForm action={saveProductCheckoutShipping} submitLabel="Save shipping rate" resetOnSuccess={false}
            className="mt-4" key={`${site.id}:${shipping?.revision ?? 0}`}>
            <input type="hidden" name="website" value={site.id} />
            <input type="hidden" name="organization" value={organization} />
            <input type="hidden" name="revision" value={shipping?.revision ?? 0} />
            <label className={labelClass} htmlFor="flat-shipping">Flat rate (USD)</label>
            <input id="flat-shipping" className={`${inputClass} max-w-48`} name="amount" defaultValue={amount}
              inputMode="decimal" placeholder="0.00" pattern="[0-9]{1,6}([.][0-9]{1,2})?" maxLength={9} required />
          </ActionForm>
        ) : <p>Flat rate (USD) · {amount || 'Awaiting setup'}</p>}
        <p>Native payment setup is pending.</p>
      </section>
      {canEdit && <ProductTestCheckout website={site.id} organization={organization} shipping={shipping !== null} />}
    </div>
  );
}
