-- Atomic validated inquiry context; existing general capture and notification contracts are unchanged.
create function public.capture_product_website_lead(p_website uuid,p_origin text,p_key uuid,p_hash text,p_contact jsonb,p_message text,p_source text,p_page text,p_products jsonb,p_runtime uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare item jsonb;c public.website_content_collections;r jsonb;v jsonb;template jsonb;variants jsonb;options jsonb;variant_label text;snapshots jsonb:='[]';lid uuid;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Service only' using errcode='42501';end if;
 if jsonb_typeof(p_products) is distinct from 'array' or jsonb_array_length(p_products)>8 then raise exception 'Invalid products' using errcode='22023';end if;
 -- The base function serializes retries and creates the lead and outbox in
 -- this transaction. A validation error below rolls all of that back.
 lid:=public.capture_website_lead(p_website,p_origin,p_key,p_hash,p_contact,p_message,p_source,p_page);
 if exists(select 1 from public.leads where id=lid and metadata ? 'products') then return lid;end if;
 if (select count(*)<>count(distinct (value->>'collectionId',value->>'productId',coalesce(value->>'variantId',''))) from jsonb_array_elements(p_products)) then raise exception 'Duplicate products' using errcode='22023';end if;
 for item in select value from jsonb_array_elements(p_products) loop
  if item-array['collectionId','productId','variantId']<>'{}'::jsonb then raise exception 'Invalid product reference' using errcode='22023';end if;
  select cc.* into c from public.website_content_collections cc join public.websites w on w.id=cc.website_id and w.organization_id=cc.organization_id where cc.id=(item->>'collectionId')::uuid and cc.website_id=p_website and cc.module='products' and cc.enabled for share of cc;
  if c.id is null then raise exception 'Product unavailable' using errcode='22023';end if;
  select value into r from jsonb_array_elements(c.published) where value->>'id'=item->>'productId' and coalesce(value->>'deleted','false')='false';
  if r is null then raise exception 'Product unavailable' using errcode='22023';end if;
  v:=null;variant_label:=null;
  if item ? 'variantId' then
   template:=c.config->'templates'->(r->>'id');template:=coalesce(template->'product',template);
   variants:=template->'variants';options:=template->'options';
   if p_runtime is not null then
    -- Variant definitions are design-owned. Read the export snapshot rather
    -- than the client payload or the currently editable design workspace.
    select section->'content'->'variants',section->'content'->'options' into variants,options
    from public.website_content_runtimes runtime
     cross join lateral jsonb_array_elements(runtime.site_definition->'pages') page
     cross join lateral jsonb_array_elements(page->'sections') section
    where runtime.id=p_runtime and runtime.website_id=p_website and runtime.organization_id=c.organization_id
     and c.key=any(runtime.binding_keys)
     and section->>'component'='commerce.option-atelier'
     and coalesce(section->'contentHub'->'product'->>'catalogue',left((page->>'id')||'-'||(section->>'id')||'-product',180))=c.key
     and section->'content'->'product'->>'productId'=coalesce(c.config->'sourceIds'->>(r->>'id'),r->'data'->>'providerRef')
     and exists(select 1 from jsonb_array_elements(section->'content'->'variants') variant where variant->>'id'=item->>'variantId')
    order by page->>'id',section->>'id' limit 1;
   end if;
   select value into v from jsonb_array_elements(coalesce(variants,'[]')) where value->>'id'=item->>'variantId';
   if v is null then raise exception 'Variant unavailable' using errcode='22023';end if;
   select string_agg(concat_ws(': ',opt->>'name',val->>'label'),' / ' order by position) into variant_label
   from jsonb_array_elements(coalesce(options,'[]')) with ordinality o(opt,position)
    cross join lateral jsonb_array_elements(opt->'values') val
   where val->>'id'=v->'optionValues'->>(opt->>'id');
   variant_label:=coalesce(variant_label,nullif(v->>'title',''),'Selected variant');
  end if;
  snapshots:=snapshots||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('collectionId',c.id,'productId',r->>'id','title',r->'data'->>'title','slug',r->>'slug','variantId',item->>'variantId','variantLabel',variant_label,'sourcePage',p_page)));
 end loop;
 update public.leads set metadata=metadata||jsonb_build_object('products',snapshots) where id=lid and not metadata ? 'products';
 return lid;
end$$;
revoke all on function public.capture_product_website_lead(uuid,text,uuid,text,jsonb,text,text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.capture_product_website_lead(uuid,text,uuid,text,jsonb,text,text,text,jsonb,uuid) to service_role;
create index leads_product_context on public.leads using gin(metadata jsonb_path_ops);
-- Security invoker: the caller's tenant RLS and explicit organization filter both apply.
create function public.product_inquiry_counts(p_org uuid,p_since timestamptz default null,p_products jsonb default null)
returns table(collection_id uuid,product_id uuid,inquiries bigint,last_received timestamptz)
language sql stable security invoker set search_path='' as $$
 with linked as (
  select l.id,l.received_at,item->>'collectionId' as collection,item->>'productId' as product
  from public.leads l cross join lateral jsonb_array_elements(
   case when jsonb_typeof(l.metadata->'products')='array' then l.metadata->'products' else '[]'::jsonb end
  ) item
  where l.organization_id=p_org and (p_since is null or l.received_at>=p_since)
 ), scoped as (
  select * from linked l
  where (p_products is not null and p_products @> jsonb_build_array(jsonb_build_object('collectionId',l.collection,'productId',l.product)))
   or (p_products is null and exists(
    select 1 from public.website_content_collections c
    where c.id::text=l.collection and c.organization_id=p_org and c.module='products' and c.enabled
     and c.draft @> jsonb_build_array(jsonb_build_object('id',l.product,'deleted',false))
   ))
 )
 select collection::uuid,product::uuid,count(distinct id),max(received_at)
 from scoped group by 1,2 order by count(distinct id) desc,max(received_at) desc,1,2 limit 32;
$$;
revoke all on function public.product_inquiry_counts(uuid,timestamptz,jsonb) from public,anon;
grant execute on function public.product_inquiry_counts(uuid,timestamptz,jsonb) to authenticated,service_role;
-- Existing refresh controller coalesces these tenant-filtered events. Local scratch DBs have no publication.
do $$declare tab text;begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  foreach tab in array array['leads','lead_events','workspace_brands'] loop
   if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=tab) then execute format('alter publication supabase_realtime add table public.%I',tab);end if;
  end loop;
 end if;
end$$;
