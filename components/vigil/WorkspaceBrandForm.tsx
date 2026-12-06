/* eslint-disable @next/next/no-img-element -- User-provided preview is never server-fetched. */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { saveWorkspaceBrand } from '@/lib/vigil/actions/workspace-brand';
import { brandPalettes, brandSchema, brandVariables, isBrandColor, type BrandTheme } from '@/lib/vigil/brand/theme';
import { useDraftGuard } from './DraftNavigation';

function ColorField({ name, value, preview, optional, onChange }: {
  name: string;
  value: string;
  preview: string;
  optional?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="workspace-brand-color-field">
      <label>
        {name}{optional && ' (optional)'}
        <input
          autoComplete="off"
          spellCheck={false}
          pattern="#[0-9a-fA-F]{6}"
          maxLength={7}
          required={!optional}
          placeholder="#123ABC"
          value={value}
          onChange={event => onChange(event.target.value)}
        />
      </label>
      <input
        type="color"
        aria-label={`Choose ${name.toLowerCase()}`}
        value={preview}
        onChange={event => onChange(event.target.value)}
      />
    </div>
  );
}

export function WorkspaceBrandForm({ initial, resetBrand, canManage }: {
  initial: BrandTheme;
  resetBrand: BrandTheme;
  canManage: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const router = useRouter();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  const primary = isBrandColor(value.primary_color) ? value.primary_color : saved.primary_color;
  const secondary = value.secondary_color && !isBrandColor(value.secondary_color)
    ? saved.secondary_color
    : value.secondary_color;
  const previewLogo = brandSchema.shape.logo_url.safeParse(value.logo_url).data;

  async function save(reset = false) {
    if (!reset && !brandSchema.safeParse(value).success) {
      setMessage('Use six-digit hex colors and a public HTTPS logo URL.');
      return false;
    }

    setPending(true);
    setMessage('');
    try {
      const result = await saveWorkspaceBrand(reset ? null : value);
      if (!result.ok) {
        setMessage(result.error);
        return false;
      }
      setSaved(reset ? resetBrand : value);
      if (reset) setValue(resetBrand);
      setMessage(reset ? 'Workspace branding reset.' : 'Workspace branding saved.');
      router.refresh();
      return true;
    } catch {
      setMessage('Branding could not be saved. Your preview is still here.');
      return false;
    } finally {
      setPending(false);
    }
  }

  useDraftGuard({
    when: canManage && dirty,
    busy: pending,
    mode: 'save',
    save: () => save(),
    release: () => setSaved(value),
    discard: () => setValue(saved),
  });

  return (
    <section className="workspace-brand-form">
      <h2>Workspace branding</h2>
      <p>Your team shares these colors. Everyone keeps their own light or dark preference.</p>
      <form onSubmit={event => { event.preventDefault(); void save(); }}>
        {canManage && (
          <fieldset className="workspace-brand-palettes" disabled={pending}>
            <legend>Color palettes</legend>
            <div className="workspace-brand-palette-grid">
              {brandPalettes.map(palette => {
                const selected = value.primary_color.toLowerCase() === palette.primary_color
                  && value.secondary_color?.toLowerCase() === palette.secondary_color;
                return (
                  <button
                    aria-pressed={selected}
                    key={palette.name}
                    type="button"
                    onClick={() => setValue({
                      ...value,
                      primary_color: palette.primary_color,
                      secondary_color: palette.secondary_color,
                    })}
                  >
                    <span className="workspace-brand-palette-swatches" aria-hidden="true">
                      <i style={{ backgroundColor: palette.primary_color }} />
                      <i style={{ backgroundColor: palette.secondary_color }} />
                    </span>
                    {palette.name}
                    {selected && <Check aria-hidden="true" size={14} />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        <fieldset className="workspace-brand-fields" disabled={!canManage || pending}>
          <legend>Custom colors and logo</legend>
          <div className="workspace-brand-fields-grid">
            <ColorField name="Primary color" value={value.primary_color} preview={primary}
              onChange={primary_color => setValue({ ...value, primary_color })} />
            <ColorField name="Secondary color" value={value.secondary_color ?? ''} preview={secondary ?? primary} optional
              onChange={secondary_color => setValue({ ...value, secondary_color: secondary_color || null })} />
            <label>
              Logo URL (HTTPS)
              <input type="url" maxLength={2000} placeholder="https://your-website.com/logo.png"
                value={value.logo_url ?? ''} onChange={event => setValue({ ...value, logo_url: event.target.value || null })} />
            </label>
          </div>
        </fieldset>
        <div className="workspace-brand-previews" style={brandVariables({ ...value, primary_color: primary, secondary_color: secondary })}>
          {['light', 'dark'].map(mode => (
            <div className="workspace-brand-preview" data-mode={mode} key={mode}>
              <small>{mode} preview</small>
              <strong>
                {previewLogo && <img src={previewLogo} alt="" width={40} height={40} referrerPolicy="no-referrer" />}
                Your workspace
              </strong>
              <div className="workspace-brand-preview-actions">
                <button type="button">Primary action</button>
                <span>Secondary accent</span>
              </div>
            </div>
          ))}
        </div>
        {canManage ? (
          <div className="workspace-brand-actions">
            <button className="btn-primary" disabled={pending || !dirty} type="submit">
              {pending ? 'Saving…' : 'Save branding'}
            </button>
            <button className="lead-button" disabled={pending} type="button" onClick={() => void save(true)}>
              Reset to website branding
            </button>
            <button className="lead-button" disabled={pending || !dirty} type="button" onClick={() => setValue(saved)}>
              Discard
            </button>
          </div>
        ) : <p>An owner or manager can update workspace branding.</p>}
        {message && <p role="status">{message}</p>}
      </form>
    </section>
  );
}
