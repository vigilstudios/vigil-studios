-- Additive ownership cutover. Catalog UUIDs, JSON snapshots and storefront keys stay in place.
create table public.workspace_brands (
 organization_id uuid primary key references public.organizations(id) on delete cascade,
 primary_color text not null check(primary_color ~ '^#[0-9a-fA-F]{6}$'),
 secondary_color text check(secondary_color ~ '^#[0-9a-fA-F]{6}$'),
 logo_url text check(length(logo_url)<=2000 and logo_url ~ '^https://[^/@[:space:]]+/' and logo_url !~ '[[:space:]\\]'),
 updated_at timestamptz not null default now()
);
alter table public.workspace_brands enable row level security;
revoke all on public.workspace_brands from public,anon,authenticated;
grant select,insert,update,delete on public.workspace_brands to authenticated;
grant all on public.workspace_brands to service_role;
create policy workspace_brand_read on public.workspace_brands for select to authenticated using(vigil.is_staff() or vigil.is_org_member(organization_id));
create policy workspace_brand_manage on public.workspace_brands for all to authenticated using(vigil.is_staff() or vigil.has_org_role(organization_id,array['owner','manager']::public.org_role[])) with check(vigil.is_staff() or vigil.has_org_role(organization_id,array['owner','manager']::public.org_role[]));

insert into public.features(code,name,description,value_kind,default_value) values
 ('products.native','Native catalog','Products Lite for product-enabled websites.','boolean','false'),
 ('products.professional_basic','Professional native catalog','Products Lite at the Professional website package ceiling.','boolean','false'),
 ('products.commerce','Commerce Pro','Provider connection eligibility, subject to website package and connection.','boolean','false'),
 ('products.edit','Catalog editing','Owner and manager product editing.','boolean','false'),
 ('products.inventory','Inventory operations','Reserved for verified inventory operations.','boolean','false'),
 ('products.orders','Commerce orders','Reserved for shipped orders visibility.','boolean','false'),
 ('products.virtue','Virtue commerce','Eligibility only; shipped capabilities and existing allowances still apply.','boolean','false')
on conflict(code) do nothing;
insert into public.plan_features(plan_id,feature_code,value)
select p.id,f.code,to_jsonb(case f.code when 'products.native' then p.code in ('care','growth','priority') when 'products.professional_basic' then p.code in ('basic','care','growth','priority') when 'products.commerce' then p.code in ('care','growth','priority') when 'products.edit' then p.code in ('basic','care','growth','priority') when 'products.virtue' then p.code in ('growth','priority') else false end)
from public.plans p cross join public.features f where f.code like 'products.%' on conflict(plan_id,feature_code) do nothing;

-- A permanent ledger of verified access at cutover; does not change subscription or storefront output.
create table vigil.legacy_product_access(website_id uuid primary key references public.websites(id) on delete cascade,organization_id uuid not null references public.organizations(id) on delete cascade,reason text not null,recorded_at timestamptz not null default now());
alter table vigil.legacy_product_access enable row level security;
revoke all on vigil.legacy_product_access from public,anon,authenticated;
grant all on vigil.legacy_product_access to service_role;
create function vigil.product_access(p_website uuid) returns jsonb language sql stable security definer set search_path='' as $$
 with site as(select w.*,p.kind,o.archived_at,o.status org_status from public.websites w join public.projects p on p.id=w.project_id join public.organizations o on o.id=w.organization_id where w.id=p_website and p.status not in ('closed','cancelled')),
 f as(select * from vigil.website_features(p_website)), flags as(select
 coalesce(bool_or(value='true' and feature_code='products.native'),false) native,
 coalesce(bool_or(value='true' and feature_code='products.professional_basic'),false) professional,
 coalesce(bool_or(value='true' and feature_code='products.commerce'),false) commerce,
 coalesce(bool_or(value='true' and feature_code='products.edit'),false) edit,
 coalesce(bool_or(value='true' and feature_code='products.virtue'),false) virtue,
 bool_or(plan_code is not null) paid from f), gate as(select s.*,f.*,
 exists(select 1 from vigil.legacy_product_access l where l.website_id=s.id) legacy,
 exists(select 1 from public.website_content_collections c where c.website_id=s.id and c.module='products' and c.enabled) enabled
 from site s cross join flags f), access as(select *,enabled and archived_at is null and org_status='active' and status<>'archived' and coalesce(paid,false) and (native or kind in ('professional','custom') and professional or legacy) allowed from gate)
 select coalesce((select jsonb_build_object('enabled',enabled,'native',allowed,'edit',allowed and (edit or legacy),'commerce',allowed and kind in ('professional','custom') and commerce,'inventory',false,'orders',false,'virtue',allowed and kind in ('professional','custom') and commerce and virtue,'legacy',legacy,'live',status='live') from access),'{}'::jsonb);
$$;
revoke all on function vigil.product_access(uuid) from public,anon,authenticated;
grant execute on function vigil.product_access(uuid) to service_role;
-- Record only live catalogs whose verified old authoring access would be
-- lost at the package cutover. Ordinary package access needs no exception.
insert into vigil.legacy_product_access(website_id,organization_id,reason)
select distinct c.website_id,c.organization_id,'Verified live product catalog with pre-cutover authoring eligibility'
from public.website_content_collections c
join public.websites w on w.id=c.website_id and w.organization_id=c.organization_id
where c.module='products' and c.enabled and w.status='live' and vigil.content_eligible(c.website_id)
 and not coalesce((vigil.product_access(c.website_id)->>'native')::boolean,false)
on conflict(website_id) do nothing;

create function public.website_product_access(p_website uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$begin
 if not exists(select 1 from public.websites w where w.id=p_website and (auth.role()='service_role' or vigil.is_staff() or vigil.is_org_member(w.organization_id))) then raise exception 'Not authorized' using errcode='42501';end if;
 return vigil.product_access(p_website);
end$$;
revoke all on function public.website_product_access(uuid) from public,anon;
grant execute on function public.website_product_access(uuid) to authenticated,service_role;
create function vigil.product_authoring_access(p_website uuid,p_actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.websites w join public.organizations o on o.id=w.organization_id where w.id=p_website and o.archived_at is null and w.status<>'archived' and (exists(select 1 from public.staff_members s where s.user_id=p_actor) or ((vigil.product_access(w.id)->>'native')::boolean and w.status='live')));
$$;
revoke all on function vigil.product_authoring_access(uuid,uuid) from public,anon;
grant execute on function vigil.product_authoring_access(uuid,uuid) to authenticated,service_role;
-- A product read may not bypass the package gate through Content Hub's broader collection policy.
drop policy content_collection_read on public.website_content_collections;
create policy content_collection_read on public.website_content_collections for select to authenticated using(case when module='products' then (vigil.is_staff() or vigil.is_org_member(organization_id) and vigil.product_authoring_access(website_id,auth.uid())) else vigil.content_viewable(website_id) end);
-- Existing media is shared within an authorized website; its ownership validation remains in the RPC.
create policy product_media_read on public.website_content_media for select to authenticated using(vigil.is_org_member(organization_id) and vigil.product_authoring_access(website_id,auth.uid()));
-- Express exports vendor their library media and may already reference those
-- stable paths. Keep accepting the same approved paths on subsequent edits.
CREATE OR REPLACE FUNCTION vigil.validate_content_records(p_module text, p_website uuid, p_rows jsonb, p_publish boolean)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare row jsonb;d jsonb;m jsonb;allowed text[];name text;v jsonb;
begin
 if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows)>500 then raise exception 'Invalid collection' using errcode='22023';end if;
 allowed=case p_module when 'portfolio' then array['title','description','category','media','context','brand','tags','link'] when 'gallery' then array['title','description','category','media','collection'] when 'testimonials' then array['title','quote','attribution','role','company','placeholder','media'] when 'products' then array['title','description','category','media','priceLabel','link','providerRef'] when 'services' then array['title','description','category','media','priceLabel','link'] when 'faq' then array['title','answer'] when 'team' then array['title','role','description','media'] end;
 if allowed is null then raise exception 'Unsupported module' using errcode='22023';end if;
 if (select count(*)<>count(distinct r->>'id') or count(*)<>count(distinct r->>'slug') from jsonb_array_elements(p_rows) r) then raise exception 'Duplicate entries' using errcode='22023';end if;
 for row in select value from jsonb_array_elements(p_rows) loop
  if jsonb_typeof(row) is distinct from 'object' or row-array['id','slug','data','deleted','featured','featuredOrder']<>'{}'::jsonb or (row->>'id')::uuid is null or row->>'slug' !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(row->>'slug')>120 or jsonb_typeof(row->'deleted') is distinct from 'boolean' or jsonb_typeof(row->'featured') is distinct from 'boolean' then raise exception 'Invalid entry' using errcode='22023';end if;
  if row ? 'featuredOrder' and (jsonb_typeof(row->'featuredOrder') is distinct from 'number' or row->>'featuredOrder' !~ '^[1-9][0-9]{0,2}$' or (row->>'featuredOrder')::numeric>500 or row->'featured'<>'true'::jsonb) then raise exception 'Invalid featured position' using errcode='22023';end if;
  d=row->'data';if jsonb_typeof(d) is distinct from 'object' or d-allowed<>'{}'::jsonb or jsonb_typeof(d->'title') is distinct from 'string' or length(d->>'title')>160 then raise exception 'Invalid fields' using errcode='22023';end if;
  for name,v in select * from jsonb_each(d) loop
   if name not in ('media','tags','placeholder') and (jsonb_typeof(v)<>'string' or length(v#>>'{}')>4000) then raise exception 'Invalid field' using errcode='22023';end if;
   if name='link' and v#>>'{}'<>'' and ((v#>>'{}') !~ '^(https://|/[^/])' or (v#>>'{}') ~ '[[:space:]\\]') then raise exception 'Invalid link' using errcode='22023';end if;
  end loop;
  if d ? 'placeholder' and jsonb_typeof(d->'placeholder')<>'boolean' then raise exception 'Invalid placeholder' using errcode='22023';end if;
  if d ? 'tags' and (jsonb_typeof(d->'tags')<>'array' or jsonb_array_length(d->'tags')>20 or exists(select 1 from jsonb_array_elements(d->'tags') t where jsonb_typeof(t)<>'string' or length(t#>>'{}')>80)) then raise exception 'Invalid tags' using errcode='22023';end if;
  if p_publish and row->'deleted'='false'::jsonb and (length(trim(d->>'title'))=0 or p_module='testimonials' and (coalesce(length(trim(d->>'quote')),0)=0 or coalesce(length(trim(d->>'attribution')),0)=0) or p_module='faq' and coalesce(length(trim(d->>'answer')),0)=0) then raise exception 'Complete required fields' using errcode='22023';end if;
  if p_module='team' and (length(coalesce(d->>'role',''))>160 or length(coalesce(d->>'description',''))>2000 or jsonb_array_length(coalesce(d->'media','[]'))>1 or exists(select 1 from jsonb_array_elements(coalesce(d->'media','[]')) as team_media(value) where team_media.value->>'type'<>'image')) then raise exception 'Use one portrait image and a short team biography' using errcode='22023';end if; if d ? 'media' then
   if jsonb_typeof(d->'media')<>'array' or jsonb_array_length(d->'media')>30 then raise exception 'Invalid media' using errcode='22023';end if;
   for m in select value from jsonb_array_elements(d->'media') loop
    if jsonb_typeof(m)<>'object' or m-array['id','type','src','poster','posterId','alt','caption','width','height']<>'{}'::jsonb or m->>'type' not in ('image','video') or jsonb_typeof(m->'alt') is distinct from 'string' or length(m->>'alt')>240 or jsonb_typeof(m->'src') is distinct from 'string' then raise exception 'Invalid media fields' using errcode='22023';end if;
    if m ? 'id' then
     if not exists(select 1 from public.website_content_media a where a.id=(m->>'id')::uuid and a.website_id=p_website and a.ready) then raise exception 'Media unavailable' using errcode='42501';end if;
     if m->>'src'<>'' then raise exception 'Use the media reference' using errcode='22023';end if;
    elsif m->>'src' !~ '^(https://|/assets/|/_vigil/assets/|/design-engine-[a-z0-9-]+/|/express-library-media/)' or m->>'src' ~ '[[:space:]\\]' then raise exception 'Invalid media address' using errcode='22023';end if;
    if m ? 'posterId' and not exists(select 1 from public.website_content_media a where a.id=(m->>'posterId')::uuid and a.website_id=p_website and a.ready and a.type='image') then raise exception 'Poster unavailable' using errcode='42501';end if;
    if m ? 'poster' and m->>'poster'<>'' and (m->>'poster' !~ '^(https://|/assets/|/_vigil/assets/|/design-engine-[a-z0-9-]+/|/express-library-media/)' or m->>'poster' ~ '[[:space:]\\]') then raise exception 'Invalid poster' using errcode='22023';end if;
    if p_publish and row->'deleted'='false'::jsonb and (length(trim(m->>'alt'))=0 or m->>'type'='video' and coalesce(m->>'poster','')='' and not(m ? 'posterId')) then raise exception 'Describe media and add video posters' using errcode='22023';end if;
   end loop;
  end if;
 end loop;
end$function$;

-- Keep the existing transactional RPC signatures, role checks and grants.
create function vigil.collection_authoring_access(p_website uuid,p_module text,p_actor uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select case when p_module='products' then vigil.product_authoring_access(p_website,p_actor)
   and (coalesce((vigil.product_access(p_website)->>'edit')::boolean,false)
        or exists(select 1 from public.staff_members s where s.user_id=p_actor))
 else vigil.content_authoring_access(p_website,p_actor) end;
$$;
revoke all on function vigil.collection_authoring_access(uuid,text,uuid) from public,anon,authenticated;

CREATE OR REPLACE FUNCTION public.save_website_content(p_collection uuid, p_expected integer, p_records jsonb, p_intent text, p_actor uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c public.website_content_collections;previous_row jsonb;next_public jsonb;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Service only' using errcode='42501';end if;
 select * into c from public.website_content_collections where id=p_collection for update;
 if c.id is null or not c.enabled or (c.module not in ('products','services','team') and exists(select 1 from public.websites w join public.projects p on p.id=w.project_id where w.id=c.website_id and p.kind='express')) or not vigil.collection_authoring_access(c.website_id,c.module,p_actor) or not exists(select 1 from public.organization_members a where a.organization_id=c.organization_id and a.user_id=p_actor and a.status='active' and a.role in ('owner','manager')) and not exists(select 1 from public.staff_members s where s.user_id=p_actor) then raise exception 'Not authorized' using errcode='42501';end if;
 if p_intent='publish' and c.config->>'deliveryPending'='true' then raise exception 'Connect this catalogue to the delivered website before publishing' using errcode='22023';end if; if c.revision is distinct from p_expected then raise exception 'Collection changed; reload' using errcode='PT409';end if;
 if p_intent not in ('draft','publish','unpublish','trash') then raise exception 'Invalid action' using errcode='22023';end if;
 perform vigil.validate_content_records(c.module,c.website_id,p_records,p_intent='publish');
 for previous_row in select value from jsonb_array_elements(c.published) loop
  if exists(select 1 from jsonb_array_elements(p_records) n where n->>'id'=previous_row->>'id' and n->>'slug' is distinct from previous_row->>'slug') then raise exception 'Keep the published address' using errcode='22023';end if;
 end loop;
 next_public=case p_intent when 'publish' then p_records when 'unpublish' then '[]'::jsonb when 'trash' then coalesce((select jsonb_agg(r) from jsonb_array_elements(c.published) r where not exists(select 1 from jsonb_array_elements(p_records) n where n->>'id'=r->>'id' and n->'deleted'='true'::jsonb)),'[]'::jsonb) else c.published end;
 update public.website_content_collections set draft=p_records,published=next_public,config=case when p_intent in ('publish','unpublish') then jsonb_set(config,'{publishedFeatured}',vigil.content_feature_config(config)) else config end,revision=revision+1,published_revision=case when p_intent in ('publish','unpublish','trash') then revision+1 else published_revision end,updated_by=p_actor,updated_at=clock_timestamp() where id=c.id;
 insert into public.website_content_history(collection_id,website_id,organization_id,revision,intent,records,actor_id) values(c.id,c.website_id,c.organization_id,c.revision+1,p_intent,p_records,p_actor);
 delete from public.website_content_media_refs where collection_id=c.id;
 insert into public.website_content_media_refs(collection_id,media_id) select distinct c.id,(m->>'id')::uuid from jsonb_array_elements(p_records||next_public) r cross join lateral jsonb_array_elements(coalesce(r->'data'->'media','[]')) m where m ? 'id' union select distinct c.id,(m->>'posterId')::uuid from jsonb_array_elements(p_records||next_public) r cross join lateral jsonb_array_elements(coalesce(r->'data'->'media','[]')) m where m ? 'posterId';
 return c.revision+1;
end$function$;

CREATE OR REPLACE FUNCTION public.reserve_content_media(p_collection uuid, p_id uuid, p_name text, p_type text, p_size bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c public.website_content_collections;project uuid;path text;extension text;limits record;usage record;
begin
 select * into c from public.website_content_collections where id=p_collection; if c.module='team' and p_type not like 'image/%' then raise exception 'Team portraits must be images' using errcode='22023';end if;
 if auth.uid() is null or c.id is null or not c.enabled or (c.module not in ('products','services','team') and exists(select 1 from public.websites w join public.projects p on p.id=w.project_id where w.id=c.website_id and p.kind='express')) or c.module not in ('portfolio','gallery','testimonials','products','services','team') or not vigil.collection_authoring_access(c.website_id,c.module,auth.uid()) or not(vigil.is_staff() or vigil.has_org_role(c.organization_id,array['owner','manager']::public.org_role[])) then raise exception 'Not authorized' using errcode='42501';end if;
 if p_type not in ('image/webp','video/mp4','video/webm') or p_size<=0 or p_size>524288000 or length(p_name)>180 then raise exception 'Unsupported file' using errcode='22023';end if;
 perform 1 from public.organizations where id=c.organization_id for update;
 select max(case when feature_code='files.max_count' and jsonb_typeof(value)='number' then (value#>>'{}')::numeric end) as count,
 max(case when feature_code='files.max_file_mb' and jsonb_typeof(value)='number' then (value#>>'{}')::numeric*1048576 end) as file,
 max(case when feature_code='files.max_total_mb' and jsonb_typeof(value)='number' then (value#>>'{}')::numeric*1048576 end) as bytes,
 bool_or(feature_code='files.video_enabled' and value='true'::jsonb) as video into limits from vigil.website_features(c.website_id);
 select count(*) as count,coalesce(sum(size_bytes),0) as bytes into usage from public.project_assets where organization_id=c.organization_id;
 if limits.count is not null and usage.count>=limits.count or limits.file is not null and p_size>limits.file or limits.bytes is not null and usage.bytes+p_size>limits.bytes or p_type like 'video/%' and not coalesce(limits.video,false) then raise exception 'File-library allowance exceeded' using errcode='23514';end if;
 select project_id into project from public.websites where id=c.website_id;
 extension=case p_type when 'image/webp' then 'webp' when 'video/mp4' then 'mp4' else 'webm' end;
 path=c.organization_id::text||'/'||project::text||'/'||p_id::text||'.'||extension;
 insert into public.project_assets(id,project_id,organization_id,kind,bucket_id,object_path,file_name,content_type,size_bytes,uploaded_by)
 values(p_id,project,c.organization_id,case when p_type like 'video/%' then 'video'::public.project_asset_kind else 'photo'::public.project_asset_kind end,'content-media',path,p_name,p_type,p_size,auth.uid());
 insert into public.website_content_media(id,website_id,organization_id,type) values(p_id,c.website_id,c.organization_id,case when p_type like 'video/%' then 'video' else 'image' end);
 return path;
end$function$;

CREATE OR REPLACE FUNCTION public.attach_content_library_media(p_collection uuid, p_asset uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c public.website_content_collections;a public.project_assets;project uuid;
begin
 select * into c from public.website_content_collections where id=p_collection;
 if auth.uid() is null or c.id is null or not c.enabled or (c.module not in ('products','services','team') and exists(select 1 from public.websites w join public.projects p on p.id=w.project_id where w.id=c.website_id and p.kind='express')) or c.module not in ('portfolio','gallery','testimonials','products','services','team') or not vigil.collection_authoring_access(c.website_id,c.module,auth.uid()) or not(vigil.is_staff() or vigil.has_org_role(c.organization_id,array['owner','manager']::public.org_role[])) then raise exception 'Not authorized' using errcode='42501';end if;
 select project_id into project from public.websites where id=c.website_id;
 select * into a from public.project_assets where id=p_asset for update;
 if c.module='team' and a.content_type not like 'image/%' then raise exception 'Team portraits must be images' using errcode='22023';end if; if a.id is null or a.organization_id<>c.organization_id or a.project_id is distinct from project or a.bucket_id<>'project-assets' or a.object_path not like c.organization_id::text||'/'||project::text||'/%' or a.content_type not in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm','video/x-m4v') or a.size_bytes<=0 then raise exception 'File unavailable' using errcode='42501';end if;
 if not exists(select 1 from storage.objects where bucket_id=a.bucket_id and name=a.object_path and (metadata->>'size')::bigint=a.size_bytes and metadata->>'mimetype'=a.content_type) then raise exception 'File upload is incomplete' using errcode='22023';end if;
 insert into public.website_content_media(id,website_id,organization_id,type,ready)
 values(a.id,c.website_id,c.organization_id,case when a.content_type like 'video/%' then 'video' else 'image' end,true)
 on conflict(id) do nothing;
 if not exists(select 1 from public.website_content_media where id=a.id and website_id=c.website_id and organization_id=c.organization_id and ready) then raise exception 'File belongs to another website' using errcode='42501';end if;
end$function$;

-- History must not expose a restricted product through the old Content Hub gate.
drop policy content_history_read on public.website_content_history;
create policy content_history_read on public.website_content_history for select to authenticated using(exists(select 1 from public.website_content_collections c where c.id=collection_id));
