import {getSpotlight} from '@/lib/vigil/products/inquiries';
import "server-only";
import { createClient } from "@/lib/supabase/server";
import { requireOrgContext } from "@/lib/vigil/auth/session";
import { readLeadFilters, leadPeriodStart } from "@/lib/vigil/leads/presentation";
import type { leadStatuses } from "@/lib/vigil/contact/contract";
export async function getLeadHub(input: Record<string, unknown>) {
  const filters = readLeadFilters({ ...input, page: typeof input.page === 'number' ? String(input.page) : input.page });
  const ctx = await requireOrgContext("/dashboard/leads"), client = await createClient();
  const page = filters.page;
  const since=leadPeriodStart(filters.period,ctx.organization.timezone);
  const scoped=()=>{let q=client.from("leads").select("*",{count:"exact"}).eq("organization_id",ctx.organization.id);if(since)q=q.gte("received_at",since);if(filters.product)q=q.contains("metadata",{products:[{productId:filters.product,...(filters.collection?{collectionId:filters.collection}:{})}]});return q;};
  let query = scoped();
  if (filters.status) query = query.eq("status",filters.status as typeof leadStatuses[number]);
  if (filters.source) query = query.eq("source",filters.source);
  if (filters.view === 'unread') query = query.is("read_at",null);
  if (filters.q?.trim()) query = query.textSearch("search_document",filters.q.trim().slice(0,200),{type:"websearch",config:"simple"});
  const [rows, unread,settings,sites,activity,total] = await Promise.all([
    query.order("received_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*25,page*25-1),
    scoped().is("read_at",null).limit(0),
    client.from("website_contact_settings").select("*").eq("organization_id",ctx.organization.id),
    client.from("websites").select("id,name,status").eq("organization_id",ctx.organization.id),
    scoped().order("received_at",{ascending:false}).order("id",{ascending:false}).limit(4),
    scoped().limit(0),
  ]);
  for (const result of [rows,unread,settings,sites,activity,total]) if (result.error) throw result.error;
  const spotlight=await getSpotlight(client,ctx.organization.id,since);
  return {spotlight,activity:activity.data??[],total:total.count??0,timezone:ctx.organization.timezone,ctx,leads:rows.data??[],count:rows.count??0,unread:unread.count??0,settings:settings.data??[],sites:sites.data??[],page};
}
export async function getLeadDetail(id: string) {
  const ctx = await requireOrgContext("/dashboard/leads"), client = await createClient();
  const {data:lead,error} = await client.from("leads").select("*").eq("id",id).eq("organization_id",ctx.organization.id).maybeSingle();
  if (error) throw error; if (!lead) return null;
  const [events,notification] = await Promise.all([
    client.from("lead_events").select("*").eq("lead_id",id).eq("organization_id",ctx.organization.id).order("created_at",{ascending:false}),
    client.from("lead_notifications").select("status,attempts,last_error,sent_at").eq("lead_id",id).eq("organization_id",ctx.organization.id).maybeSingle(),
  ]);
  if (events.error) throw events.error; if (notification.error) throw notification.error;
  return {lead,events:events.data??[],notification:notification.data,ctx};
}
