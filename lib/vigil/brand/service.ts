import 'server-only';
import type {DbClient} from '@/lib/vigil/types';
import {brandSchema,fallbackBrand} from './theme';
export async function getWorkspaceBrand(client:DbClient,org:string){const {data,error}=await client.from('workspace_brands').select('primary_color,secondary_color,logo_url').eq('organization_id',org).maybeSingle();if(error?.code==='PGRST205'||error?.code==='42P01')return null;if(error)throw error;const parsed=brandSchema.safeParse(data);return parsed.success?parsed.data:null;}
export {fallbackBrand};
