-- Connection metadata is owned by provider_links. Tokens and OAuth challenges
-- are service-only, with tenant checks at the server entry points.
create unique index shopify_store_per_website on public.provider_links(entity_id)
 where provider='other' and resource_kind='shopify_store' and entity_type='website';

create table public.shopify_oauth_states (
 state_hash text primary key check(state_hash ~ '^[a-f0-9]{64}$'),
 website_id uuid not null references public.websites(id) on delete cascade,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 shop text not null check(shop ~ '^[a-z0-9][a-z0-9-]{0,62}[.]myshopify[.]com$'),
 expires_at timestamptz not null
);
create index shopify_oauth_expiry on public.shopify_oauth_states(expires_at);
alter table public.shopify_oauth_states enable row level security;
revoke all on public.shopify_oauth_states from public,anon,authenticated;
grant all on public.shopify_oauth_states to service_role;

create table public.shopify_credentials (
 website_id uuid primary key references public.websites(id) on delete cascade,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 provider_link_id uuid not null unique references public.provider_links(id) on delete cascade,
 sealed_tokens text,
 lease_id uuid,
 lease_until timestamptz,
 connected_at timestamptz,
 last_read_at timestamptz
);
alter table public.shopify_credentials enable row level security;
revoke all on public.shopify_credentials from public,anon,authenticated;
grant all on public.shopify_credentials to service_role;

create function public.reserve_shopify_connection(p_website uuid,p_org uuid,p_shop text,p_lease uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare link uuid;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Service only' using errcode='42501';end if;
 if p_shop is null or p_shop !~ '^[a-z0-9][a-z0-9-]{0,62}[.]myshopify[.]com$' or p_lease is null or not exists(
  select 1 from public.websites w where w.id=p_website and w.organization_id=p_org and w.status='live'
   and coalesce((vigil.product_access(w.id)->>'commerce')::boolean,false)
 ) then return false;end if;
 insert into public.provider_links(provider,resource_kind,external_id,entity_type,entity_id)
 values('other','shopify_store',p_shop,'website',p_website) on conflict do nothing;
 select id into link from public.provider_links
 where provider='other' and resource_kind='shopify_store' and external_id=p_shop and entity_type='website' and entity_id=p_website for update;
 if link is null then return false;end if;
 insert into public.shopify_credentials(website_id,organization_id,provider_link_id,lease_id,lease_until)
 values(p_website,p_org,link,p_lease,now()+interval '45 seconds')
 on conflict(website_id) do update set lease_id=excluded.lease_id,lease_until=excluded.lease_until
 where shopify_credentials.organization_id=p_org and shopify_credentials.provider_link_id=link
  and (shopify_credentials.lease_until is null or shopify_credentials.lease_until<=now());
 return found;
end$$;
revoke all on function public.reserve_shopify_connection(uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.reserve_shopify_connection(uuid,uuid,text,uuid) to service_role;

create function public.record_shopify_uninstall(p_shop text,p_event text,p_at timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Service only' using errcode='42501';end if;
 if p_shop is null or p_shop !~ '^[a-z0-9][a-z0-9-]{0,62}[.]myshopify[.]com$'
   or p_event is null or length(p_event) not between 1 and 100 or p_at is null then
  raise exception 'Invalid Shopify delivery' using errcode='22023';
 end if;
 insert into public.webhook_events(provider,event_id,event_type,payload,status,processed_at)
 values('other','shopify:'||p_event,'app/uninstalled',jsonb_build_object('shop',p_shop),'processed',now())
 on conflict(provider,event_id) do nothing;
 if not found then return;end if;
 update public.shopify_credentials c set sealed_tokens=null,lease_id=null,lease_until=null
 from public.provider_links l
 where c.provider_link_id=l.id and l.provider='other' and l.resource_kind='shopify_store'
  and l.external_id=p_shop and (c.connected_at is null or c.connected_at<=p_at);
end$$;
revoke all on function public.record_shopify_uninstall(text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.record_shopify_uninstall(text,text,timestamptz) to service_role;
