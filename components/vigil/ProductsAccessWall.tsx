import Link from 'next/link';
import { DashboardHeading } from './DashboardHeading';
import { PremiumWall } from './PremiumWall';

export function ProductsAccessWall({ mode = 'upgrade' }: { mode?: 'upgrade' | 'website' | 'launch' }) {
  const launch = mode === 'launch';
  return (
    <div className="products-hub">
      <DashboardHeading title="Products" description="Manage your product catalog and website publishing." />
      <PremiumWall
        feature="Products"
        previewKind="products"
        mode={launch ? 'launch' : 'paid'}
        title={launch ? 'Website publishing opens at launch' : undefined}
        planHint={launch ? 'Included in your plan' : 'Products Lite'}
        description={launch
          ? 'Prepare products in your Vigil catalog now. Website publishing opens when your website is live and its product list is connected.'
          : 'Products Lite comes with Express on Care or higher, and Professional or Custom Build on Basic or higher.'}
        note={mode === 'upgrade' ? 'Your saved products and published catalog are retained.' : undefined}
        action={launch ? (
          <Link href="/dashboard/products/native" className="btn-primary premium-upgrade">Open Vigil catalog</Link>
        ) : mode === 'website' ? (
          <Link href="/find-your-fit" className="btn-primary premium-upgrade">Explore website packages</Link>
        ) : undefined}
      />
    </div>
  );
}
