import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DashboardHeading } from '@/components/vigil/DashboardHeading';
import { createClient } from '@/lib/supabase/server';
import { requireOrgContext } from '@/lib/vigil/auth/session';
import { productTestConfig } from '@/lib/vigil/products/test-checkout';
import '../products.css';

export const metadata = { title: 'Product orders' };
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default async function ProductOrdersPage() {
  if (!productTestConfig()) notFound();
  const [ctx, client] = await Promise.all([requireOrgContext('/dashboard/products/orders'), createClient()]);
  const { data: orders, error } = await client.from('product_test_orders').select('id,title,subtotal_cents,shipping_cents,paid_at')
    .eq('organization_id', ctx.organization.id).order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (
    <div className="products-hub">
      <DashboardHeading title="Orders" description="Stripe test orders"
        actions={<Link href="/dashboard/products/checkout" className="lead-button">Checkout setup</Link>} />
      <section className="products-panel">
        {orders.length ? (
          <ul className="divide-y divide-[color:var(--border)]">
            {orders.map(order => (
              <li key={order.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
                <div>
                  <h2>{order.title}</h2>
                  <p>{order.paid_at ? 'Test payment confirmed' : 'Awaiting test payment'}</p>
                </div>
                <div className="text-right">
                  <strong>{dollars.format((order.subtotal_cents + order.shipping_cents) / 100)}</strong>
                  <p>{dollars.format(order.shipping_cents / 100)} shipping</p>
                </div>
              </li>
            ))}
          </ul>
        ) : <p>No test orders yet.</p>}
      </section>
    </div>
  );
}
