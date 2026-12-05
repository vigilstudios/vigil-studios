'use server';
import {z} from 'zod';
import {revalidatePath} from 'next/cache';
import {requireOrgContextOrThrow,assertOrgRole} from '@/lib/vigil/auth/session';
import {createClient} from '@/lib/supabase/server';
import {authorizeCollection,saveCollection} from '@/lib/vigil/content/service';
import {ForbiddenError,toActionError,type ActionResult} from '@/lib/vigil/auth/errors';
export async function saveProductCollection(id:string,revision:number,records:unknown,intent:'draft'|'publish'|'unpublish'|'trash'):Promise<ActionResult<{revision:number}>>{try{const ctx=await requireOrgContextOrThrow();await assertOrgRole(ctx,['owner','manager']);const client=await createClient(),c=await authorizeCollection(client,ctx.organization.id,z.string().uuid().parse(id));if(c.module!=='products')throw new ForbiddenError();const result=await saveCollection(client,ctx.organization.id,ctx.user.id,c.id,z.number().int().positive().parse(revision),records,z.enum(['draft','publish','unpublish','trash']).parse(intent));revalidatePath('/dashboard/products','layout');revalidatePath('/dashboard/leads','layout');return {ok:true,data:result};}catch(e){return toActionError(e);}}

export async function saveProductBookingResource(collection:string,product:string,resource:string|null):Promise<ActionResult>{try{const ctx=await requireOrgContextOrThrow();await assertOrgRole(ctx,['owner','manager']);if(process.env.VIGIL_BOOKINGS_ENABLED!=='true')throw new ForbiddenError();const client=await createClient();await authorizeCollection(client,ctx.organization.id,z.string().uuid().parse(collection));const {error}=await client.rpc('link_product_booking_resource',{p_collection:collection,p_product:z.string().uuid().parse(product),p_resource:resource?z.string().uuid().parse(resource):undefined});if(error)throw error;revalidatePath('/dashboard/products','layout');revalidatePath('/dashboard/leads','layout');return {ok:true,data:undefined};}catch(e){return toActionError(e);}}
