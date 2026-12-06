-- A paid, eligible business can prepare its private catalog before the website
-- is live or has a product placement. Public authoring keeps its existing gate.
create or replace function vigil.product_access(p_website uuid) returns jsonb language sql stable security definer set search_path='' as $$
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
 from site s cross join flags f), eligibility as(select *,archived_at is null and org_status='active' and status<>'archived' and coalesce(paid,false) and (native or kind in ('professional','custom') and professional or legacy) catalog from gate),
 access as(select *,enabled and catalog allowed from eligibility)
 select coalesce((select jsonb_build_object('enabled',enabled,'catalog',catalog,'catalogEdit',catalog and (edit or legacy),'native',allowed,'edit',allowed and (edit or legacy),'commerce',allowed and kind in ('professional','custom') and commerce,'inventory',false,'orders',false,'virtue',allowed and kind in ('professional','custom') and commerce and virtue,'legacy',legacy,'live',status='live') from access),'{}'::jsonb);
$$;

create function vigil.workspace_product_access(p_organization uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with organization as (
    select id from public.organizations
    where id = p_organization and status = 'active' and archived_at is null
  ), sites as (
    select vigil.product_access(w.id) as access
    from public.websites w join organization o on o.id = w.organization_id
  ), standalone_subscription as (
    select s.plan_id, s.status, s.current_period_end
    from public.subscriptions s join organization o on o.id = s.organization_id
    where s.website_id is null and not exists (select 1 from sites)
    order by s.created_at desc, s.id desc limit 1
  ), standalone_flags as (
    select f.code, coalesce(override.value, plan.value, f.default_value) = 'true'::jsonb as enabled
    from standalone_subscription s cross join public.features f
    left join public.plan_features plan on plan.plan_id = s.plan_id and plan.feature_code = f.code
    left join public.entitlement_overrides override on override.organization_id = p_organization
      and override.feature_code = f.code and (override.expires_at is null or override.expires_at > now())
    where f.code in ('products.native', 'products.edit') and (
      s.status in ('active', 'trialing', 'past_due') and (s.current_period_end is null or s.current_period_end > now())
      or s.status = 'canceled' and s.current_period_end > now()
    )
  ), access as (
    select (access->>'catalog')::boolean as catalog, (access->>'catalogEdit')::boolean as edit from sites
    union all
    select
      bool_or(enabled) filter (where code = 'products.native'),
      bool_or(enabled) filter (where code = 'products.native') and bool_or(enabled) filter (where code = 'products.edit')
    from standalone_flags
  )
  select jsonb_build_object('catalog', coalesce(bool_or(catalog), false), 'edit', coalesce(bool_or(edit), false))
  from access;
$$;
revoke all on function vigil.workspace_product_access(uuid) from public, anon, authenticated;
grant execute on function vigil.workspace_product_access(uuid) to service_role;

create function public.workspace_product_access(p_organization uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.role() is distinct from 'service_role' and not vigil.is_staff() and not vigil.is_org_member(p_organization) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return vigil.workspace_product_access(p_organization);
end;
$$;
revoke all on function public.workspace_product_access(uuid) from public, anon;
grant execute on function public.workspace_product_access(uuid) to authenticated, service_role;

drop policy workspace_products_member_read on public.workspace_products;
create policy workspace_products_member_read on public.workspace_products for select to authenticated
  using (organization_id in (
    select membership.organization_id
    from public.organization_members membership
    where membership.user_id = (select auth.uid()) and membership.status = 'active'
      and (public.workspace_product_access(membership.organization_id)->>'catalog')::boolean
  ));

-- Recheck access under the same transaction as the existing revision and role checks.
create or replace function public.save_workspace_product(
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
  ) or not (vigil.workspace_product_access(p_organization)->>'edit')::boolean then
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
