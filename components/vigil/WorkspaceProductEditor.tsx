'use client';

/* eslint-disable @next/next/no-img-element -- Authorized product photos and temporary local previews. */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus } from 'lucide-react';
import { useDraftGuard } from './DraftNavigation';
import { FileUploadButton } from './FileUploadButton';

export type WorkspaceProductInput = {
  id: string;
  revision: number;
  title: string;
  description: string;
  category: string;
  price: string;
  photo?: string;
  archived: boolean;
};

export function WorkspaceProductEditor({ product, organization, canWrite }: { product: WorkspaceProductInput; organization: string; canWrite: boolean }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [image, setImage] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [removed, setRemoved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function save(archive = product.archived) {
    if (!form.current || !canWrite || busy || !form.current.reportValidity()) return false;
    const values = new FormData(form.current);
    values.set('organization', organization);
    values.set('revision', String(product.revision));
    values.set('archive', String(archive));
    values.set('removePhoto', String(removed));
    if (image) values.set('image', image);
    setError('');
    setBusy(true);
    try {
      const response = await fetch(`/api/products/catalog/${product.id}`, { method: 'POST', body: values });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setDirty(false);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save the product. Try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveAndReturn(archive = product.archived) {
    if (await save(archive)) {
      router.push('/dashboard/products/native');
      router.refresh();
    }
  }

  useDraftGuard({ when: canWrite && (dirty || busy), busy, mode: 'save', save,
    discard: () => { form.current?.reset(); setImage(undefined); setPreview(undefined); setRemoved(false); },
    release: () => setDirty(false),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveAndReturn();
  }

  const photo = preview || (!removed ? product.photo : undefined);
  return <form ref={form} onSubmit={submit} onChange={() => setDirty(true)} className="products-panel workspace-product-form">
    <div>
      <h2>Product details</h2>
      <label className="lead-field">Product name<input name="title" defaultValue={product.title} required maxLength={160} readOnly={!canWrite || busy} /></label>
      <label className="lead-field">Description<textarea name="description" defaultValue={product.description} rows={5} maxLength={4000} readOnly={!canWrite || busy} /></label>
      <label className="lead-field">Category<input name="category" defaultValue={product.category} maxLength={100} readOnly={!canWrite || busy} /></label>
      <label className="lead-field">Price<input name="price" defaultValue={product.price} maxLength={160} placeholder="e.g. $24" readOnly={!canWrite || busy} /></label>
    </div>
    <div>
      <h2>Product photo</h2>
      <figure>{photo ? <img src={photo} alt={product.title || 'Product photo'} /> : <ImagePlus size={27} aria-hidden="true" />}</figure>
      {canWrite && <>
        <FileUploadButton className="lead-button" ariaLabel="Add product photo" accept="image/jpeg,image/png,image/webp" disabled={busy}
          onFiles={([selected]) => {
            if (!selected) return;
            if (selected.size > 3 * 1024 * 1024) { setError('Choose a JPG, PNG or WebP image under 3 MB.'); return; }
            setError(''); setImage(selected); setPreview(URL.createObjectURL(selected)); setRemoved(false); setDirty(true);
          }}>{photo ? 'Replace photo' : 'Add photo'}</FileUploadButton>
        {photo && <button type="button" className="lead-button" disabled={busy} onClick={() => {
          setImage(undefined); setPreview(undefined); setRemoved(true); setDirty(true);
        }}>Remove photo</button>}
      </>}
    </div>
    {(canWrite || error) && <footer>
      {error && <p className="products-error" role="alert">{error}</p>}
      {canWrite && <>
        <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
        {product.revision > 0 && <button className="lead-button" type="button" disabled={busy}
          onClick={() => void saveAndReturn(!product.archived)}>{product.archived ? 'Restore product' : 'Archive product'}</button>}
      </>}
    </footer>}
  </form>;
}
