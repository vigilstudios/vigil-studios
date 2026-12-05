import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Clock3, Package, RefreshCw, Search, TriangleAlert } from 'lucide-react';
import { connectShopify } from '@/lib/vigil/actions/shopify';
import { readShopifyCatalog, shopifyAdminUrl, storeCollectionId, storePanels, storeProductId } from '@/lib/vigil/products/shopify/catalog';
import { configuration } from '@/lib/vigil/products/shopify/protocol';
import './commerce-catalog.css';

type Params = Record<string, string | string[] | undefined>;
const value = (params: Params, key: string) => typeof params[key] === 'string' ? params[key] : '';
const label = (state: string) => state.charAt(0).toUpperCase() + state.slice(1);
const date = (timestamp: string) => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(timestamp)) + ' UTC';
function stock(amount: number | null | undefined) {
  if (amount == null) return <span className="commerce-muted">Not tracked</span>;
  return <span className="commerce-stock" data-level={amount <= 0 ? 'out' : amount < 5 ? 'low' : 'good'}>{amount <= 0 ? 'Out of stock' : `${amount} available`}</span>;
}
function ProductImage({ src }: { src: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element -- Shopify CDN images; no server-side fetching.
  return src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="product-placeholder"><Package size={20} /></span>;
}
export async function CommerceCatalog({ website, organization, manage, params }: { website: string; organization: string; manage: boolean; params: Params }) {
  const config = configuration();
  const input = value(params, 'panel'), panel = storePanels.find(tab => tab === input) ?? 'overview';
  const query = value(params, 'q').slice(0, 80);
  const cursor = value(params, 'after').slice(0, 512) || null;
  const productId = value(params, 'product'), collectionId = value(params, 'collection');
  const base = `/dashboard/products?website=${website}&view=shopify`;
  const href = (tab: string, extra: Record<string, string> = {}) => `${base}&${new URLSearchParams({ panel: tab, ...extra })}`;
  if (!config) return <section className="products-panel"><h2>Shopify setup</h2><p>Store connection will be available when the Shopify integration is configured.</p></section>;
  const store = await readShopifyCatalog(config, {
    website, organization, panel, query, cursor,
    productId: storeProductId.test(productId) ? productId : undefined,
    collectionId: storeCollectionId.test(collectionId) ? collectionId : undefined,
  }).catch(() => null);
  if (!store) return <section className="products-panel"><h2>Shopify catalog unavailable</h2><p>Try again in a moment.</p></section>;
  const notice = value(params, 'notice');
  const { shop, connection, detail, collections, variants, totals, selectedCollection, pageInfo } = store;
  const products = await store.catalog?.list() ?? [];
  const state = connection.state;
  const related = { ...(query ? { q: query } : {}), ...(productId ? { product: productId } : {}), ...(collectionId ? { collection: collectionId } : {}) };
  const next = pageInfo?.hasNextPage && pageInfo.endCursor ? href(panel, { ...related, after: pageInfo.endCursor }) : undefined;
  return <div className="commerce-design">
    {notice && <p className="products-note" role="status">{notice === 'invalid-shop' ? 'Enter your store’s myshopify.com address.' : 'Shopify authorization could not be completed. Try connecting again.'}</p>}
    {shop && <div className="commerce-connection" data-state={state}>
      <span className="commerce-store"><Package size={18} /><span><strong>{shop}</strong><small>Shopify</small></span></span>
      <span className="commerce-sync">{state === 'synced' ? <CheckCircle2 size={15} /> : state === 'syncing' ? <RefreshCw size={15} /> : <TriangleAlert size={15} />}<span>
        <strong>{{ synced: 'Synced', syncing: 'Syncing', sync_failed: 'Sync failed', reconnect_required: 'Reconnect required' }[state]}</strong>
        <small>{connection.lastSyncedAt ? `Last verified read ${date(connection.lastSyncedAt)}` : 'Awaiting first successful catalog read'}</small>
      </span></span>
      {state === 'synced' && <a href={shopifyAdminUrl(shop, detail?.id)} target="_blank" rel="noopener noreferrer">Open in Shopify <ArrowUpRight size={13} /></a>}
    </div>}
    {(!shop || state === 'reconnect_required') && <section className="products-panel">
      <h2>{shop ? 'Reconnect your store' : 'Connect a Shopify store'}</h2>
      {manage ? <form className="products-controls" action={connectShopify}>
        <input type="hidden" name="website" value={website} />
        <label>Store address <input name="shop" type="text" autoCapitalize="none" placeholder="your-store.myshopify.com" maxLength={77} defaultValue={shop ?? ''} readOnly={Boolean(shop)} required /></label>
        <button className="lead-button">{shop ? 'Reconnect store' : 'Connect store'}</button>
      </form> : <p>An owner or manager can authorize the Shopify connection.</p>}
    </section>}
    {shop && state !== 'synced' && state !== 'reconnect_required' && <section className="products-panel">
      <h2>{state === 'syncing' ? 'Shopify authorization is refreshing' : 'Shopify data is temporarily unavailable'}</h2>
      <Link className="lead-button" href={href(panel, related)}>Retry catalog read</Link>
    </section>}
    {state === 'synced' && <>
      <nav className="products-tabs" aria-label="Shopify catalog views">
        {storePanels.map(tab => <Link key={tab} aria-current={panel === tab ? 'page' : undefined} href={href(tab)}>{label(tab)}</Link>)}
      </nav>
      {productId ? detail ? <div className="commerce-columns commerce-editor">
        <section className="products-panel"><Link href={href('catalog')}>← Catalog</Link><h2>{detail.title}</h2><p>{detail.description}</p><div className="commerce-editor-image"><ProductImage src={detail.image} /></div><h3 className="commerce-subtitle">Variants and pricing</h3>
          {variants?.map(variant => <div className="commerce-variant" key={variant.id}><span>{variant.title}<small>{variant.sku ?? 'No SKU'} · {stock(variant.inventory)}</small></span><strong>{variant.compareAt && <del>{variant.compareAt} </del>}{variant.price}</strong></div>)}
        </section><aside className="products-panel"><h2>Organization</h2><p>{detail.category || 'No product type'}</p><p>{detail.shopStatus && label(detail.shopStatus.toLowerCase())}</p><p>{stock(detail.inventory)}</p></aside>
      </div> : <section className="products-panel"><h2>Product unavailable</h2><Link href={href('catalog')}>Return to catalog</Link></section>
      : totals ? <>
        <section className="products-summary">{[['Active products', totals.active], ['Draft products', totals.draft]].map(([name, count]) => <div className="products-panel" key={name}><span>{name}</span><strong>{count}</strong></div>)}</section>
        <div className="commerce-columns"><section className="products-panel"><h2>Inventory health</h2><p>Stock for recently updated products</p>
          {products.filter(row => row.inventory != null).map(row => <Link className="commerce-attention-row" href={row.href} key={row.id}><ProductImage src={row.image} /><strong>{row.title}</strong>{stock(row.inventory)}</Link>)}
          <Link href={href('inventory')}>View inventory <ArrowUpRight size={13} /></Link>
        </section><section className="products-panel"><h2>Recent catalog activity</h2>{products.map(row => <div className="commerce-event" key={row.id}><Clock3 size={15} /><span><Link href={row.href}>{row.title}</Link><small>{row.updatedAt && date(row.updatedAt)}</small></span></div>)}{!products.length && <p>Your Shopify catalog is empty.</p>}</section></div>
      </> : collections ? <section className="products-collections">
        {collections.map(row => <Link className="products-panel commerce-collection" key={row.id} href={href('catalog', { collection: row.id })}><ProductImage src={row.image} /><div><h2>{row.title}</h2>{row.count !== null && <p>{row.count} products</p>}<span>View products <ArrowUpRight size={13} /></span></div></Link>)}
        {!collections.length && <div className="products-panel"><h2>No collections found</h2></div>}
      </section> : <section className="products-panel products-catalog">
        <header><div><h2>{selectedCollection ?? (panel === 'inventory' ? 'Inventory' : 'Product catalog')}</h2><p>{panel === 'inventory' ? 'Tracked availability across locations.' : 'Listings and variants from your connected store.'}</p></div></header>
        {collectionId ? <Link href={href('collections')}>← Collections</Link> : <form className="products-controls">
          <input type="hidden" name="website" value={website} /><input type="hidden" name="view" value="shopify" /><input type="hidden" name="panel" value={panel} />
          <label className="products-search"><Search size={16} /><input name="q" type="search" defaultValue={query} placeholder="Search Shopify products…" aria-label="Search Shopify products" /></label><button className="lead-button">Search</button>
        </form>}
        <div className="products-table-scroll"><table><thead><tr><th>Product</th><th>Type / variants</th><th>{panel === 'inventory' ? 'Available' : 'Price from'}</th><th>Status</th></tr></thead>
          <tbody>{products.map(row => <tr key={row.id}><td><Link className="product-title" href={row.href}><ProductImage src={row.image} /><strong>{row.title}</strong></Link></td><td>{row.category || '—'}<small>{row.variants !== undefined && `${row.variants} variants`}</small></td><td>{panel === 'inventory' ? stock(row.inventory) : row.priceLabel}</td><td><span className="product-status" data-status={row.status}>{'shopStatus' in row ? label(String(row.shopStatus).toLowerCase()) : label(row.status)}</span></td></tr>)}</tbody>
        </table></div>{!products.length && <p className="products-empty">No products found.</p>}
      </section>}
      {(next || cursor) && <nav className="products-controls" aria-label="Shopify pagination">{cursor && <Link href={href(panel, related)}>First page</Link>}{next && <Link href={next}>Next page</Link>}</nav>}
    </>}
  </div>;
}
