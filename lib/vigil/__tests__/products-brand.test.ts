import {describe,it,expect} from 'vitest';
import {brandPalettes,brandSchema,brandVariables,readableAccent,contrast,brandContrastSurfaces} from '../brand/theme';
import {readLeadFilters,leadHubHref,leadBackHref,leadPeriodStart} from '../leads/presentation';
import {contactSubmissionSchema} from '../contact/contract';
describe('workspace accent readability',()=>{
 for(const color of ['#000000','#ffffff','#ffff00','#6550d5','#000033','#ff0000','#00ff00','#178776'])for(const background of ['#ffffff','#181a1b'])it(`${color} on ${background}`,()=>{const adjusted=readableAccent(color,background);expect(contrast(adjusted,background)).toBeGreaterThanOrEqual(4.5);});
 it('keeps original brand and optional secondary without changing surfaces',()=>{expect(brandVariables({primary_color:'#ffffff',secondary_color:'#178776',logo_url:null})).toMatchObject({'--brand-primary':'#ffffff','--brand-secondary':'#178776'});});
 it('keeps actions, focus indicators and the traffic series legible on warm and dark surfaces',()=>{
  for(const color of ['#000000','#ffffff','#ffff00','#6550d5','#ff00ff']){
   const variables=brandVariables({primary_color:color,secondary_color:color,logo_url:null}) as Record<string,string>;
   for(const mode of ['light','dark'] as const)for(const surface of brandContrastSurfaces[mode]){
    expect(contrast(variables[`--brand-${mode}`],surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(variables[`--brand-chart-${mode}`],surface)).toBeGreaterThanOrEqual(4.5);
   }
  }
  expect(()=>brandVariables({primary_color:'#ffffff',secondary_color:'#',logo_url:null})).not.toThrow();
 });
 it('gives presets and custom colors distinct, readable hover fills in both modes', () => {
  const custom = ['#000000', '#ffffff', '#ffff00', '#000033', '#ff00ff', '#ff0000'].map(primary_color => ({
   primary_color, secondary_color: null,
  }));
  for (const { primary_color, secondary_color } of [...brandPalettes, ...custom]) {
   const theme = brandSchema.parse({ primary_color, secondary_color, logo_url: null });
   const variables = brandVariables(theme) as Record<string, string>;
   for (const mode of ['light', 'dark'] as const) {
    const hover = variables[`--brand-${mode}-hover`];
    expect(hover).not.toBe(variables[`--brand-${mode}`]);
    expect(contrast(hover, mode === 'light' ? '#ffffff' : '#151718')).toBeGreaterThanOrEqual(4.5);
   }
  }
 });
 it('rejects script and credential-bearing logos',()=>{for(const logo_url of ['javascript:alert(1)','https://user:password@example.com/logo.png'])expect(brandSchema.safeParse({primary_color:'#6550d5',secondary_color:null,logo_url}).success).toBe(false);});
});
describe('inquiry filters and stable context',()=>{
 it('retains product and period through navigation and safe return',()=>{const f=readLeadFilters({product:'da000000-0000-4000-8000-000000000051',collection:'da000000-0000-4000-8000-000000000041',period:'7d',status:'won',view:'unread',page:'2'});expect(leadBackHref(leadHubHref(f))).toBe(leadHubHref(f));expect(leadBackHref('https://evil.test/dashboard/leads')).toBe('/dashboard/leads');});
 it('uses workspace midnight across daylight saving time',()=>{expect(leadPeriodStart('today','America/New_York',Date.parse('2026-11-01T18:00:00Z'))).toBe('2026-11-01T04:00:00.000Z');expect(leadPeriodStart('7d','America/New_York',Date.parse('2026-11-03T18:00:00Z'))).toBe('2026-10-28T04:00:00.000Z');expect(leadPeriodStart('all')).toBeNull();});
 it('does not accept visitor-supplied snapshots or tenant context',()=>{const base={submissionId:'da000000-0000-4000-8000-000000000061',captchaToken:'token',name:'Visitor',email:'visitor@example.test',message:'Inquiry',sourcePage:'https://example.com/shop'};const product={collectionId:'da000000-0000-4000-8000-000000000041',productId:'da000000-0000-4000-8000-000000000051'};expect(contactSubmissionSchema.safeParse({...base,products:[product]}).success).toBe(true);expect(contactSubmissionSchema.safeParse({...base,products:[{...product,title:'Forged title'}]}).success).toBe(false);expect(contactSubmissionSchema.parse(base).products).toBeUndefined();});
});
