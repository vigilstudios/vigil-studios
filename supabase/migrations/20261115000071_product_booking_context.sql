create table public.product_booking_resources(
 collection_id uuid not null,product_id uuid not null,website_id uuid not null,organization_id uuid not null,resource_id uuid not null,
 primary key(collection_id,product_id),
 foreign key(collection_id,website_id,organization_id) references public.website_content_collections(id,website_id,organization_id) on delete cascade,
 foreign key(resource_id,website_id,organization_id) references public.booking_resources(id,website_id,organization_id) on delete cascade
);
alter table public.product_booking_resources enable row level security;
revoke all on public.product_booking_resources from public,anon,authenticated;
grant select on public.product_booking_resources to authenticated;grant all on public.product_booking_resources to service_role;
create function vigil.product_booking_access(p_website uuid,p_org uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.websites w where w.id=p_website and w.organization_id=p_org
  and (vigil.is_staff() or vigil.is_org_member(p_org))
  and vigil.product_authoring_access(w.id,auth.uid()) and vigil.booking_entitled(w.id));
$$;
revoke all on function vigil.product_booking_access(uuid,uuid) from public,anon,authenticated;
grant execute on function vigil.product_booking_access(uuid,uuid) to authenticated;
create policy product_booking_read on public.product_booking_resources for select to authenticated using(vigil.product_booking_access(website_id,organization_id)
 and exists(select 1 from public.website_content_collections c where c.id=collection_id and c.enabled
  and c.draft @> jsonb_build_array(jsonb_build_object('id',product_id,'deleted',false)))
 and exists(select 1 from public.booking_resources r where r.id=resource_id and r.active));
create function public.link_product_booking_resource(p_collection uuid,p_product uuid,p_resource uuid default null) returns void language plpgsql security definer set search_path='' as $$
declare c public.website_content_collections;begin
 select * into c from public.website_content_collections where id=p_collection and module='products' and enabled for share;
 if c.id is null or not vigil.product_authoring_access(c.website_id,auth.uid()) or not vigil.booking_entitled(c.website_id) then raise exception 'Catalog and Bookings access required' using errcode='42501';end if;
 perform vigil.booking_manage(c.website_id);
 if not vigil.is_staff() and not coalesce((vigil.product_access(c.website_id)->>'edit')::boolean,false) then raise exception 'Catalog editing required' using errcode='42501';end if;
 if not exists(select 1 from jsonb_array_elements(c.draft) r where r->>'id'=p_product::text and coalesce(r->>'deleted','false')='false') then raise exception 'Product unavailable' using errcode='22023';end if;
 if p_resource is null then delete from public.product_booking_resources where collection_id=p_collection and product_id=p_product;
 else
  if not exists(select 1 from public.booking_resources where id=p_resource and website_id=c.website_id and organization_id=c.organization_id and active for share) then raise exception 'Resource unavailable' using errcode='22023';end if;
  insert into public.product_booking_resources values(c.id,p_product,c.website_id,c.organization_id,p_resource) on conflict(collection_id,product_id) do update set resource_id=excluded.resource_id;
 end if;
 perform vigil.booking_audit('product.booking_resource_linked','website',c.website_id,c.organization_id,null,jsonb_build_object('collection',c.id,'product',p_product,'resource',p_resource));
end$$;
revoke all on function public.link_product_booking_resource(uuid,uuid,uuid) from public,anon;
grant execute on function public.link_product_booking_resource(uuid,uuid,uuid) to authenticated;

-- Read the same fixed-resource availability predicate used to accept bookings.
-- Dining party sizes are handled by the restaurant booking flow.
create function public.booking_resource_availability(p_website uuid,p_resource uuid,p_day date)
returns table(service_id uuid,service_name text,starts_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare settings public.booking_settings;
begin
 select * into settings from public.booking_settings s where s.website_id=p_website
 and (vigil.is_staff() or vigil.is_org_member(s.organization_id));
 if settings.website_id is null or not vigil.booking_entitled(p_website) then
  raise exception 'Bookings access required' using errcode='42501';
 end if;
 if p_day is null or p_day<(now() at time zone settings.time_zone)::date
 or p_day>(now() at time zone settings.time_zone)::date+settings.horizon_days then return;end if;
 if not exists(select 1 from public.booking_resources r where r.id=p_resource and r.website_id=p_website and r.organization_id=settings.organization_id and r.active and r.kind<>'table') then return;end if;
 return query
 select s.id,s.name,slots.instant
 from (select b.* from public.booking_services b where b.website_id=p_website and b.resource_id=p_resource and b.organization_id=settings.organization_id and b.active and b.allocation='fixed'
  order by b.name,b.id limit 20) s
 cross join lateral generate_series(p_day::timestamp at time zone settings.time_zone, (p_day+1)::timestamp at time zone settings.time_zone-interval '15 minutes',interval '15 minutes') slots(instant)
 where vigil.booking_choose_resource(p_website,p_resource,null,slots.instant,s.duration,s.buffer_before,s.buffer_after)=p_resource
 order by s.name,s.id,slots.instant
 limit 1000;
end$$;
revoke all on function public.booking_resource_availability(uuid,uuid,date) from public,anon,authenticated;
grant execute on function public.booking_resource_availability(uuid,uuid,date) to authenticated;
