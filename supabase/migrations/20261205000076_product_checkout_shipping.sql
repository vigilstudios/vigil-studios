-- Draft checkout settings for the US storefront pilot. Payment activation is separate.
create table public.product_checkout_shipping (
  website_id uuid primary key references public.websites(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  amount_cents integer not null check (amount_cents between 0 and 99999999),
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);

create trigger product_checkout_shipping_same_org before insert or update
  on public.product_checkout_shipping for each row execute function vigil.enforce_same_org_references();
create trigger product_checkout_shipping_updated before update
  on public.product_checkout_shipping for each row execute function vigil.set_updated_at();

alter table public.product_checkout_shipping enable row level security;
revoke all on public.product_checkout_shipping from public, anon, authenticated;
grant select on public.product_checkout_shipping to authenticated;
grant all on public.product_checkout_shipping to service_role;
create policy product_checkout_shipping_read on public.product_checkout_shipping for select to authenticated
  using (case when vigil.is_org_member(organization_id) then
    public.website_product_access(website_id) @> '{"commerce":true,"live":true}'::jsonb else false end);

create function public.save_product_checkout_shipping(
  p_website uuid, p_organization uuid, p_amount_cents integer, p_revision integer
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  next_revision integer;
begin
  if not vigil.has_org_role(p_organization, array['owner','manager']::public.org_role[])
    or not exists (select 1 from public.websites where id = p_website and organization_id = p_organization)
    or not (vigil.product_access(p_website) @> '{"commerce":true,"live":true,"edit":true}'::jsonb) then
    raise exception 'Checkout setup is unavailable for this website.' using errcode = '42501';
  end if;
  if p_amount_cents is null or p_amount_cents not between 0 and 99999999 then
    raise exception 'Enter a valid shipping amount.' using errcode = '22023';
  end if;

  if p_revision = 0 then
    insert into public.product_checkout_shipping (website_id, organization_id, amount_cents)
    values (p_website, p_organization, p_amount_cents)
    on conflict (website_id) do nothing returning revision into next_revision;
  else
    update public.product_checkout_shipping
    set amount_cents = p_amount_cents, revision = revision + 1
    where website_id = p_website and organization_id = p_organization and revision = p_revision
    returning revision into next_revision;
  end if;
  if next_revision is null then
    raise exception 'The shipping rate changed. Refresh before saving.' using errcode = 'PT409';
  end if;
  return next_revision;
end;
$$;
revoke all on function public.save_product_checkout_shipping(uuid, uuid, integer, integer) from public, anon;
grant execute on function public.save_product_checkout_shipping(uuid, uuid, integer, integer) to authenticated;
