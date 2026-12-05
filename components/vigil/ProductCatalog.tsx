'use client';

/* eslint-disable @next/next/no-img-element -- Authorized signed catalog images. */
import Link from 'next/link';
import { useState } from 'react';
import { Package, Plus, Search } from 'lucide-react';
import { productHref, type CatalogProduct } from '@/lib/vigil/products/contract';

const pageSize = 25;
const statusOptions = ['All statuses', 'Published', 'Draft', 'Archived'] as const;
const workspaceStatusOptions = ['All statuses', 'Saved', 'Archived'] as const;

export function ProductCatalog({ collections, products, canWrite, createHref }: {
  collections: { id: string; label: string }[];
  products: CatalogProduct[];
  canWrite: boolean;
  createHref?: string;
}) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all statuses');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('order');
  const [page, setPage] = useState(1);
  const categories = [...new Set(products.flatMap(product => product.category ? [product.category] : []))];
  const collectionNames = new Map(collections.map(collection => [collection.id, collection.label]));
  const query = search.trim().toLowerCase();
  const results = products.filter(product => (
    (status === 'all statuses' ? product.status !== 'archived' : product.status === status)
    && (!category || product.category === category)
    && `${product.title} ${product.description}`.toLowerCase().includes(query)
  ));
  if (sort !== 'order') results.sort((first, second) => (
    sort === 'az' ? first.title.localeCompare(second.title) : second.title.localeCompare(first.title)
  ));
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(page, pages);

  return <section className="products-panel products-catalog" aria-labelledby="product-catalog-heading">
    <header>
      <div>
        <h2 id="product-catalog-heading"><Package size={17} aria-hidden="true" /> Product catalog</h2>
        <p>{createHref ? 'Manage the listings, photos and prices in your Vigil catalog.' : 'Manage listings, media, pricing labels and publication.'}</p>
      </div>
      {createHref && canWrite ? <Link className="products-add" href={createHref}><Plus size={15} aria-hidden="true" />Add product</Link>
        : collections.length === 1 ? <Link className={canWrite ? 'products-add' : 'lead-button products-manage'}
        href={productHref(collections[0].id) + (canWrite ? '?add=1' : '')}>
        {canWrite ? <><Plus size={15} aria-hidden="true" />Add product</> : 'Open catalog →'}
      </Link> : canWrite && collections.length > 1 && <details className="products-add-options">
        <summary className="products-add"><Plus size={15} aria-hidden="true" />Add product</summary>
        <ul aria-label="Choose a collection">{collections.map(collection => <li key={collection.id}>
          <Link href={`${productHref(collection.id)}?add=1`}>{collection.label}</Link>
        </li>)}</ul>
      </details>}
    </header>
    <div className="products-controls" role="search" aria-label="Filter products">
      <label className="products-search"><Search size={15} aria-hidden="true" />
        <span className="lead-sr-only">Search products</span>
        <input type="search" placeholder="Search products…" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
      </label>
      <label><span className="lead-sr-only">Status</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
        {(createHref ? workspaceStatusOptions : statusOptions).map(label => <option key={label} value={label.toLowerCase()}>{label}</option>)}
      </select></label>
      <label><span className="lead-sr-only">Category</span><select value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}>
        <option value="">All categories</option>{categories.map(label => <option key={label}>{label}</option>)}
      </select></label>
      <label><span className="lead-sr-only">Sort</span><select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}>
        <option value="order">Catalog order</option><option value="az">Name A–Z</option><option value="za">Name Z–A</option>
      </select></label>
    </div>
    <div className="products-table-scroll"><table>
      <thead><tr><th scope="col">Product</th><th scope="col">{createHref ? 'Category' : 'Category / collection'}</th><th scope="col">Price</th><th scope="col">Status</th></tr></thead>
      <tbody>{results.slice((current - 1) * pageSize, current * pageSize).map(product => <tr key={`${product.collectionId}:${product.id}`}>
        <td><Link className="product-title" href={product.href}>
          {product.image ? <img src={product.image} alt="" loading="lazy" width={44} height={44} />
            : <span className="product-placeholder"><Package size={18} aria-hidden="true" /></span>}
          <span><strong>{product.title || 'Untitled product'}</strong><small>{product.category || collectionNames.get(product.collectionId)}</small></span>
        </Link></td>
        <td>{product.category || 'Uncategorized'}<small>{collectionNames.get(product.collectionId)}</small></td>
        <td>{product.priceLabel || 'Not set'}</td>
        <td><span className="product-status" data-status={product.status}>{product.status}</span></td>
      </tr>)}</tbody>
    </table></div>
    {!results.length && <div className="products-empty">
      <Package size={28} aria-hidden="true" />
      <h3>{products.length ? 'No products match these filters' : 'Your catalog is ready for its first product'}</h3>
      <p>{products.length ? 'Try another search or status.' : canWrite ? 'Add a photo, name and price to get started.' : 'A catalog editor can add the first product.'}</p>
    </div>}
    <footer><span role="status">{results.length} {results.length === 1 ? 'product' : 'products'} · Page {current} of {pages}</span>
      <div><button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></div>
    </footer>
  </section>;
}
