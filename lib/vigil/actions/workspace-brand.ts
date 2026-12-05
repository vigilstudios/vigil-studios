'use server';
import {revalidatePath} from 'next/cache';
import {requireOrgContextOrThrow,assertOrgRole} from '@/lib/vigil/auth/session';
import {createClient} from '@/lib/supabase/server';
import {toActionError,type ActionResult} from '@/lib/vigil/auth/errors';
import {brandSchema} from '@/lib/vigil/brand/theme';
export async function saveWorkspaceBrand(input:unknown):Promise<ActionResult>{try{const ctx=await requireOrgContextOrThrow();await assertOrgRole(ctx,['owner','manager']);const client=await createClient();const result=input===null?await client.from('workspace_brands').delete().eq('organization_id',ctx.organization.id):await client.from('workspace_brands').upsert({...brandSchema.parse(input),organization_id:ctx.organization.id,updated_at:new Date().toISOString()});if(result.error)throw result.error;revalidatePath('/dashboard','layout');return {ok:true,data:undefined};}catch(e){return toActionError(e);}}
