import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { FlaskConical } from 'lucide-react';
import { z } from 'zod';
import { runProductTestCheckout } from '@/lib/vigil/actions/product-test-checkout';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { linkedTestMerchant, productTestConfig, productTestStripe, testMerchantReady } from '@/lib/vigil/products/test-checkout';
import { ActionForm } from './ActionControls';

const publishedItem = z.object({
  id: z.uuid(),
  deleted: z.literal(false),
  data: z.object({ title: z.string(), priceLabel: z.string().trim().regex(/^\$\d{1,6}(\.\d{1,2})?$/) }),
});

export async function ProductTestCheckout({ website, organization, shipping }: {
  website: string; organization: string; shipping: boolean;
}) {
  const config = productTestConfig();
  if (!config) return null;
  const admin = createAdminClient();
  const account = await linkedTestMerchant(admin, organization);
  const ready = account ? await testMerchantReady(productTestStripe(config), account).catch(() => false) : false;
  const client = await createClient();

  const items = new Map<string, { title: string; priceLabel: string }>();
  if (ready && shipping) {
    const [collections, publications] = await Promise.all([
      client.from('website_content_collections').select('id,published').eq('organization_id', organization)
        .eq('website_id', website).eq('module', 'products').eq('enabled', true).not('published_revision', 'is', null).order('id'),
      client.from('workspace_product_publications').select('product_id,collection_id')
        .eq('website_id', website).eq('organization_id', organization),
    ]);
    if (collections.error) throw collections.error;
    if (publications.error) throw publications.error;
    const ids = new Set(publications.data.map(link => `${link.collection_id}:${link.product_id}`));
    for (const collection of collections.data) {
      if (!Array.isArray(collection.published)) continue;
      for (const row of collection.published) {
        const item = publishedItem.safeParse(row).data;
        if (item && ids.has(`${collection.id}:${item.id}`) && !items.has(item.id)) items.set(item.id, item.data);
      }
    }
  }

  return <section className="products-panel products-context-card mt-4 max-w-xl">
    <h2><FlaskConical size={17} aria-hidden="true" /> Test payments</h2>
    <p>{ready ? 'Your Stripe test account can accept test payments.' : 'Set up a connected merchant in the Stripe sandbox.'}</p>
    {ready ? (
      <>
        <Link href="/dashboard/products/orders" className="lead-button mt-3">View test orders</Link>
        {items.size ? (
          <ul className="mt-3 divide-y divide-[color:var(--border)]" aria-label="Published products for test checkout">
            {Array.from(items, ([id, product]) => <li key={id} className="py-3">
              <strong>{product.title}</strong><span className="ml-2">{product.priceLabel}</span>
              <ActionForm action={runProductTestCheckout} submitLabel="Open test checkout">
                <input type="hidden" name="website" value={website} />
                <input type="hidden" name="organization" value={organization} />
                <input type="hidden" name="product" value={id} />
                <input type="hidden" name="order" value={randomUUID()} />
              </ActionForm>
            </li>)}
          </ul>
        ) : <p>{shipping ? 'Publish a Vigil product with a USD price to try checkout.' : 'Save a shipping rate to try checkout.'}</p>}
      </>
    ) : (
      <ActionForm action={runProductTestCheckout} submitLabel={account ? 'Continue Stripe onboarding' : 'Enable test payments'}>
        <input type="hidden" name="website" value={website} />
        <input type="hidden" name="organization" value={organization} />
      </ActionForm>
    )}
  </section>;
}
