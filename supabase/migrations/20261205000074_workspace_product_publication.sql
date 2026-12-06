alter table public.workspace_products add unique (id, organization_id);

create table public.workspace_product_publications (
  collection_id uuid not null,
  website_id uuid not null,
  organization_id uuid not null,
  product_id uuid not null,
  source_revision integer not null check (source_revision > 0),
  primary key (collection_id, product_id),
  foreign key (collection_id, website_id, organization_id)
    references public.website_content_collections(id, website_id, organization_id) on delete cascade,
  foreign key (product_id, organization_id)
    references public.workspace_products(id, organization_id) on delete cascade
);
create index workspace_product_publications_product_idx on public.workspace_product_publications (product_id, organization_id);
alter table public.workspace_product_publications enable row level security;
revoke all on public.workspace_product_publications from public, anon, authenticated;
grant select on public.workspace_product_publications to authenticated;
grant all on public.workspace_product_publications to service_role;
create policy workspace_product_publications_read on public.workspace_product_publications for select to authenticated
  using (exists (select 1 from public.website_content_collections c where c.id = collection_id));

-- Commit the reviewed website snapshot and its updated authoring draft together.
-- Delegate media, slug, entitlement, history, and reference checks to the existing writer.
create function public.publish_workspace_products(
  p_collection uuid, p_expected integer, p_runtime uuid, p_selected jsonb,
  p_published jsonb, p_draft jsonb, p_actor uuid
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  c public.website_content_collections;
  target_organization uuid;
  selected record;
  product public.workspace_products;
  next_revision integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Service only' using errcode = '42501';
  end if;
  select organization_id into target_organization from public.website_content_collections where id = p_collection;
  perform 1 from public.organizations where id = target_organization and status = 'active'
    and archived_at is null for update;
  if not found or not exists (
    select 1 from public.organization_members where organization_id = target_organization
      and user_id = p_actor and status = 'active' and role in ('owner', 'manager')
  ) then
    raise exception 'Catalog publishing is unavailable for this workspace.' using errcode = '42501';
  end if;

  select * into c from public.website_content_collections where id = p_collection for update;
  if not found or c.module <> 'products' or c.adapter <> 'professional' or not c.enabled
    or coalesce((c.config->>'deliveryPending')::boolean, false)
    or coalesce((c.config->>'singleton')::boolean, false)
    or coalesce((c.config->>'featuredSlotBudget')::integer, 0) > 0 then
    raise exception 'This collection cannot receive workspace products.' using errcode = '22023';
  end if;
  if c.revision is distinct from p_expected or p_runtime is distinct from (
    select id from public.website_content_runtimes
      where website_id = c.website_id and organization_id = c.organization_id
      order by created_at desc, id desc limit 1
  ) or not exists (
    select 1 from public.website_content_runtimes r where r.id = p_runtime and c.key = any(r.binding_keys)
  ) then
    raise exception 'The website changed. Reload before publishing.' using errcode = 'PT409';
  end if;

  for selected in select * from jsonb_to_recordset(p_selected) as item(id uuid, revision integer) loop
    select * into product from public.workspace_products
      where id = selected.id and organization_id = c.organization_id;
    if not found or product.revision is distinct from selected.revision or (
      product.archived_at is not null and not exists (
        select 1 from public.workspace_product_publications link
          where link.collection_id = c.id and link.product_id = product.id
      )
    ) then
      raise exception 'A selected product changed. Reload before publishing.' using errcode = 'PT409';
    end if;
  end loop;

  next_revision := public.save_website_content(c.id, c.revision, p_published, 'publish', p_actor);
  if p_draft is distinct from p_published then
    next_revision := public.save_website_content(c.id, next_revision, p_draft, 'draft', p_actor);
  end if;

  delete from public.workspace_product_publications link where link.collection_id = c.id
    and not exists (select 1 from jsonb_to_recordset(p_selected) as item(id uuid) where item.id = link.product_id);
  insert into public.workspace_product_publications (collection_id, website_id, organization_id, product_id, source_revision)
    select c.id, c.website_id, c.organization_id, item.id, item.revision
    from jsonb_to_recordset(p_selected) as item(id uuid, revision integer)
  on conflict (collection_id, product_id) do update set source_revision = excluded.source_revision
    where exists (select 1 from public.workspace_products source
      where source.id = excluded.product_id and source.archived_at is null);
  return next_revision;
end;
$$;
revoke all on function public.publish_workspace_products(uuid, integer, uuid, jsonb, jsonb, jsonb, uuid)
  from public, anon, authenticated;
grant execute on function public.publish_workspace_products(uuid, integer, uuid, jsonb, jsonb, jsonb, uuid)
  to service_role;
