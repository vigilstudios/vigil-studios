import 'server-only';
import {createClient} from '@/lib/supabase/server';
import {requireOrgContext} from '@/lib/vigil/auth/session';
import type {DbClient} from '@/lib/vigil/types';
import {contentSites,contentCollections} from '@/lib/vigil/content/service';
import {productAccess} from './access';
export {productAccess} from './access';
export async function productSites(client:DbClient,org:string,knownSites?:Awaited<ReturnType<typeof contentSites>>){const sites=knownSites??await contentSites(client,org);return Promise.all(sites.map(async site=>({...site,products:await productAccess(client,site.id)})));}
export async function getProductWorkspace(website?:string){const ctx=await requireOrgContext('/dashboard/products'),client=await createClient(),sites=await productSites(client,ctx.organization.id);const site=website?sites.find(s=>s.id===website):sites.find(s=>s.products.enabled&&s.products.native&&s.products.live)??sites.find(s=>s.products.enabled);const allowed=Boolean(site&&(site.products.native&&site.products.live||ctx.staffRole));const collections=allowed?(await contentCollections(client,site!.id,ctx.organization.id)).filter(c=>c.binding.module==='products'):[];return {ctx,sites,site,collections,allowed,canWrite:allowed&&Boolean(ctx.isImpersonating&&ctx.staffRole||site?.products.edit&&['owner','manager'].includes(ctx.role))};}
