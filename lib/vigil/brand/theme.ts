import { z } from 'zod';
import type { CSSProperties } from 'react';
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i);
export const brandSchema = z.object({primary_color:hexColor,secondary_color:hexColor.nullable(),logo_url:z.string().url().max(2000).refine(value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}).nullable()}).strict();
export type BrandTheme = z.infer<typeof brandSchema>;
export const fallbackBrand: BrandTheme = {primary_color:'#6550d5',secondary_color:null,logo_url:null};

export const brandPalettes = [
  { name: 'Iris', primary_color: '#6550d5', secondary_color: '#137b72' },
  { name: 'Cobalt', primary_color: '#375dcc', secondary_color: '#7f53b5' },
  { name: 'Evergreen', primary_color: '#267252', secondary_color: '#9b5d26' },
  { name: 'Terracotta', primary_color: '#a84d33', secondary_color: '#78643e' },
  { name: 'Rose', primary_color: '#a94368', secondary_color: '#7456a2' },
  { name: 'Slate', primary_color: '#4e6078', secondary_color: '#78644f' },
] as const;

export function isBrandColor(value: string): boolean {
  return hexColor.safeParse(value).success;
}

function mixWithGray(hex: string, gray: number, amount: number): string {
  return '#' + hex.slice(1).match(/../g)!.map(channel =>
    Math.round(parseInt(channel, 16) * (1 - amount) + gray * amount).toString(16).padStart(2, '0'),
  ).join('');
}

export function luminance(hex:string){const c=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
export function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
/** Adjust only the functional accent; preserve the exact brand swatch. */
export function readableAccent(hex:string,background:string){let color=hex;const target=luminance(background)>.5?0:255;for(let n=0;n<100&&contrast(color,background)<4.6;n++){color=mixWithGray(color,target,.06);}return color;}
export const brandContrastSurfaces = {
 light: ['#ffffff','#f6f6f2','#e7e8e4'],
 dark: ['#151718','#181a1b','#25292a'],
} as const;
type BrandMode = keyof typeof brandContrastSurfaces;

function functionalColor(color: string, mode: BrandMode) {
 const surfaces=brandContrastSurfaces[mode];
 if(!isBrandColor(color)) color=fallbackBrand.primary_color;
 // The lightest dark surface and the darkest light surface determine legibility.
 return readableAccent(color,surfaces[2]);
}

function hoverColor(color: string, mode: BrandMode) {
  const surface = brandContrastSurfaces[mode][2];
  const gray = mode === 'light' ? 0 : 255;
  // Near black or white, move toward the middle while there is ample contrast.
  const softer = mixWithGray(color, 255 - gray, .15);
  if (contrast(softer, surface) >= 8) return softer;
  return mixWithGray(color, gray, .15);
}

export function brandVariables(theme:BrandTheme):CSSProperties{
 const light = functionalColor(theme.primary_color, 'light');
 const dark = functionalColor(theme.primary_color, 'dark');
 return {
  '--brand-primary':theme.primary_color,
  '--brand-secondary':theme.secondary_color??theme.primary_color,
  '--brand-light':light,
  '--brand-dark':dark,
  '--brand-light-hover':hoverColor(light,'light'),
  '--brand-dark-hover':hoverColor(dark,'dark'),
  ...(theme.secondary_color?{
   '--brand-chart-light':functionalColor(theme.secondary_color,'light'),
   '--brand-chart-dark':functionalColor(theme.secondary_color,'dark'),
  }:{}),
 } as CSSProperties;
}
