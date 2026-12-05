import { z } from 'zod';
import type { CSSProperties } from 'react';
export const brandSchema = z.object({primary_color:z.string().regex(/^#[0-9a-f]{6}$/i),secondary_color:z.string().regex(/^#[0-9a-f]{6}$/i).nullable(),logo_url:z.string().url().max(2000).refine(value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}).nullable()}).strict();
export type BrandTheme = z.infer<typeof brandSchema>;
export const fallbackBrand: BrandTheme = {primary_color:'#6550d5',secondary_color:null,logo_url:null};
export function luminance(hex:string){const c=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
export function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
/** Adjust only the functional accent; preserve the exact brand swatch. */
export function readableAccent(hex:string,background:string){let color=hex;const target=luminance(background)>.5?0:255;for(let n=0;n<100&&contrast(color,background)<4.6;n++){color='#'+color.slice(1).match(/../g)!.map(v=>Math.round(parseInt(v,16)*.94+target*.06).toString(16).padStart(2,'0')).join('');}return color;}
export const brandContrastSurfaces = {
 light: ['#ffffff','#f6f6f2','#e7e8e4'],
 dark: ['#151718','#181a1b','#25292a'],
} as const;
function functionalColor(color: string, mode: keyof typeof brandContrastSurfaces) {
 const surfaces=brandContrastSurfaces[mode];
 if(!/^#[0-9a-f]{6}$/i.test(color)) color=fallbackBrand.primary_color;
 // The lightest dark surface and the darkest light surface determine legibility.
 return readableAccent(color,surfaces[2]);
}
export function brandVariables(theme:BrandTheme):CSSProperties{
 return {
  '--brand-primary':theme.primary_color,
  '--brand-secondary':theme.secondary_color??theme.primary_color,
  '--brand-light':functionalColor(theme.primary_color,'light'),
  '--brand-dark':functionalColor(theme.primary_color,'dark'),
  ...(theme.secondary_color?{
   '--brand-chart-light':functionalColor(theme.secondary_color,'light'),
   '--brand-chart-dark':functionalColor(theme.secondary_color,'dark'),
  }:{}),
 } as CSSProperties;
}
