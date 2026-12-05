import { WorkspaceProductCatalog } from '@/components/vigil/WorkspaceProductCatalog';
import { requireOrgContext } from '@/lib/vigil/auth/session';
import '../products.css';

export const metadata = { title: 'Vigil catalog' };

export default async function NativeProductsPage() {
  return <WorkspaceProductCatalog ctx={await requireOrgContext('/dashboard/products/native')} />;
}
