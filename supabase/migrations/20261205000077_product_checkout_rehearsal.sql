-- Isolated test orders share the catalog and shipping configuration but do not
-- enter the live order, inventory, or notification workflows.
create table public.product_test_orders (
  id uuid primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  website_id uuid not null references public.websites(id) on delete cascade,
  product_id uuid not null,
  title text not null,
  subtotal_cents integer not null check (subtotal_cents >= 50),
  shipping_cents integer not null check (shipping_cents >= 0),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  foreign key (product_id, organization_id) references public.workspace_products(id, organization_id) on delete cascade,
  check (subtotal_cents::bigint + shipping_cents <= 99999999)
);

create index product_test_orders_workspace_created on public.product_test_orders (organization_id, created_at desc);
create trigger product_test_orders_same_org before insert or update on public.product_test_orders
  for each row execute function vigil.enforce_same_org_references();
alter table public.product_test_orders enable row level security;
revoke all on public.product_test_orders from public, anon, authenticated;
grant select on public.product_test_orders to authenticated;
grant all on public.product_test_orders to service_role;
create policy product_test_orders_read on public.product_test_orders for select to authenticated
  using (case when vigil.is_org_member(organization_id) then
    public.website_product_access(website_id) @> '{"commerce":true,"live":true}'::jsonb else false end);

create unique index product_test_stripe_link
  on public.provider_links (resource_kind, entity_id)
  where provider = 'stripe' and resource_kind in ('product_test_account', 'product_test_checkout');

create function public.prepare_product_test_order(
  p_order uuid, p_organization uuid, p_website uuid, p_product uuid, p_actor uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  attempt public.product_test_orders;
begin
  if auth.role() is distinct from 'service_role'
    or not exists (select 1 from public.organization_members
      where organization_id = p_organization and user_id = p_actor and role in ('owner','manager') and status = 'active')
    or not exists (select 1 from public.websites where id = p_website and organization_id = p_organization)
    or not (vigil.product_access(p_website) @> '{"commerce":true,"live":true,"edit":true}'::jsonb) then
    raise exception 'Test checkout is unavailable for this website.' using errcode = '42501';
  end if;

  select * into attempt from public.product_test_orders where id = p_order and organization_id = p_organization
    and website_id = p_website and product_id = p_product;
  if found then return to_jsonb(attempt); end if;

  -- Charge the price and title a shopper can actually see. Drafts may have
  -- changed since the storefront was published.
  insert into public.product_test_orders (id, organization_id, website_id, product_id, title, subtotal_cents, shipping_cents)
  select p_order, p_organization, p_website, p_product, entry.value->'data'->>'title',
    (substring(trim(entry.value->'data'->>'priceLabel') from 2)::numeric * 100)::integer, shipping.amount_cents
  from public.workspace_product_publications publication
  join public.workspace_products product on product.id = publication.product_id and product.organization_id = publication.organization_id
  join public.website_content_collections collection on collection.id = publication.collection_id
  join public.product_checkout_shipping shipping on shipping.website_id = publication.website_id
  cross join lateral jsonb_array_elements(collection.published) entry
  where publication.website_id = p_website and publication.organization_id = p_organization and publication.product_id = p_product
    and product.archived_at is null and collection.enabled and collection.module = 'products' and collection.published_revision is not null
    and entry.value->>'id' = p_product::text and entry.value->>'deleted' = 'false'
    and trim(entry.value->'data'->>'priceLabel') ~ '^\$[0-9]{1,6}(\.[0-9]{1,2})?$'
  order by collection.id
  limit 1
  on conflict (id) do nothing;

  select * into attempt from public.product_test_orders where id = p_order and organization_id = p_organization
    and website_id = p_website and product_id = p_product;
  if not found then
    raise exception 'Publish this product with a USD price and save a shipping rate.' using errcode = '22023';
  end if;
  return to_jsonb(attempt);
end;
$$;
revoke all on function public.prepare_product_test_order(uuid, uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.prepare_product_test_order(uuid, uuid, uuid, uuid, uuid) to service_role;

create function public.settle_product_test_order(
  p_order uuid, p_session text, p_account text, p_subtotal integer, p_shipping integer, p_total integer
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Service only.' using errcode = '42501';
  end if;
  update public.product_test_orders attempt
  set paid_at = coalesce(attempt.paid_at, now())
  where attempt.id = p_order and attempt.subtotal_cents = p_subtotal and attempt.shipping_cents = p_shipping
    and attempt.subtotal_cents + attempt.shipping_cents = p_total
    and exists (select 1 from public.provider_links link where link.provider = 'stripe'
      and link.resource_kind = 'product_test_checkout' and link.entity_type = 'product_test_order'
      and link.entity_id = attempt.id and link.external_id = p_session and link.metadata->>'account' = p_account);
  return found;
end;
$$;
revoke all on function public.settle_product_test_order(uuid, text, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.settle_product_test_order(uuid, text, text, integer, integer, integer) to service_role;
