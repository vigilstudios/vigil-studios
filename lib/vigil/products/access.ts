import 'server-only';
import type {DbClient} from '@/lib/vigil/types';
import {noProductAccess,type ProductAccess} from './contract';
export async function productAccess(client:DbClient,website:string):Promise<ProductAccess>{const {data,error}=await client.rpc('website_product_access',{p_website:website});if(error?.code==='PGRST202'||error?.code==='42883')return noProductAccess;if(error)throw error;return {...noProductAccess,...data as Partial<ProductAccess>};}
