-- A business can author a catalog before it has a website or a provider account.
create table public.workspace_products (
  id uuid primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  category text not null default '' check (char_length(category) <= 100),
  price_label text not null default '' check (char_length(price_label) <= 160),
  photo_path text,
  photo_bytes integer not null default 0,
  revision integer not null default 1 check (revision > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((photo_path is null and photo_bytes = 0) or (
    photo_path is not null and photo_bytes between 1 and 3145728
    and photo_path ~ ('^' || organization_id || '/' || id || '/[0-9a-f-]{36}\.webp$')
  ))
);
create index workspace_products_organization_idx on public.workspace_products (organization_id, id);
create trigger workspace_products_updated before update on public.workspace_products
  for each row execute function vigil.set_updated_at();

alter table public.workspace_products enable row level security;
revoke all on public.workspace_products from public, anon, authenticated;
grant select on public.workspace_products to authenticated;
grant all on public.workspace_products to service_role;
create policy workspace_products_member_read on public.workspace_products for select to authenticated
  using (vigil.is_org_member(organization_id) and exists (
    select 1 from public.organizations o where o.id = organization_id and o.archived_at is null
  ));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('workspace-product-photos', 'workspace-product-photos', false, 3145728, array['image/webp']);

-- Only the server can register normalized photos. The writer still checks the
-- acting membership in the transaction and requires the product's exact revision.
create function public.save_workspace_product(
  p_organization uuid, p_actor uuid, p_id uuid, p_revision integer, p_title text,
  p_description text, p_category text, p_price_label text, p_archived boolean,
  p_photo_path text default null, p_photo_bytes integer default 0
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  previous public.workspace_products%rowtype;
  next_revision integer;
  max_files bigint;
  max_file_bytes bigint;
  max_total_bytes bigint;
  files_in_use bigint;
  bytes_in_use bigint;
begin
  perform 1 from public.organizations where id = p_organization and status = 'active'
    and archived_at is null for update;
  if not found or not exists (
    select 1 from public.organization_members where organization_id = p_organization
      and user_id = p_actor and status = 'active' and role in ('owner', 'manager')
  ) then
    raise exception 'Catalog editing is unavailable for this workspace.' using errcode = '42501';
  end if;

  select * into previous from public.workspace_products where organization_id = p_organization and id = p_id;
  if p_revision is null or p_revision <> coalesce(previous.revision, 0) then
    raise exception 'The product changed. Reload it before saving.' using errcode = 'PT409';
  end if;

  if p_photo_path is not null and p_photo_path is distinct from previous.photo_path then
    select
      max((value #>> '{}')::bigint) filter (where feature_code = 'files.max_count'),
      max((value #>> '{}')::bigint) filter (where feature_code = 'files.max_file_mb') * 1048576,
      max((value #>> '{}')::bigint) filter (where feature_code = 'files.max_total_mb') * 1048576
    into max_files, max_file_bytes, max_total_bytes
    from vigil.resolve_entitlements(p_organization)
    where feature_code in ('files.max_count', 'files.max_file_mb', 'files.max_total_mb')
      and jsonb_typeof(value) = 'number';

    select count(*), coalesce(sum(size_bytes), 0) into files_in_use, bytes_in_use from (
      select size_bytes from public.project_assets where organization_id = p_organization
      union all
      select photo_bytes from public.workspace_products where organization_id = p_organization
        and id <> p_id and photo_path is not null
    ) files;
    if files_in_use >= max_files or p_photo_bytes > max_file_bytes
      or bytes_in_use + p_photo_bytes > max_total_bytes then
      raise exception 'This photo exceeds your workspace file allowance.' using errcode = 'PT422';
    end if;
  end if;

  if previous.id is null then
    insert into public.workspace_products (
      id, organization_id, title, description, category, price_label, photo_path, photo_bytes
    ) values (
      p_id, p_organization, btrim(p_title), p_description, p_category, p_price_label, p_photo_path, p_photo_bytes
    ) on conflict (id) do nothing returning revision into next_revision;
  else
    update public.workspace_products set
      title = btrim(p_title), description = p_description, category = p_category,
      price_label = p_price_label, photo_path = p_photo_path, photo_bytes = p_photo_bytes,
      archived_at = case when p_archived then coalesce(previous.archived_at, now()) end,
      revision = previous.revision + 1
    where organization_id = p_organization and id = p_id returning revision into next_revision;
  end if;
  if next_revision is null then
    raise exception 'The product changed. Reload it before saving.' using errcode = 'PT409';
  end if;
  return next_revision;
end;
$$;
revoke all on function public.save_workspace_product(uuid, uuid, uuid, integer, text, text, text, text, boolean, text, integer)
  from public, anon, authenticated;
grant execute on function public.save_workspace_product(uuid, uuid, uuid, integer, text, text, text, text, boolean, text, integer)
  to service_role;
