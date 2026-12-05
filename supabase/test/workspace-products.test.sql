begin;
create schema workspace_product_test;
create function workspace_product_test.ok(value boolean, label text) returns void language plpgsql as $$
begin
  if value is distinct from true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok - workspace products: %', label;
end $$;
create function workspace_product_test.reject(command text, expected text, label text) returns void language plpgsql as $$
begin
  begin execute command;
  exception when others then
    if sqlstate <> expected then raise; end if;
    raise notice 'ok - workspace products: %', label;
    return;
  end;
  raise exception 'FAIL: % was permitted', label;
end $$;
grant usage on schema workspace_product_test to anon, authenticated, service_role;
grant execute on all functions in schema workspace_product_test to anon, authenticated, service_role;

insert into auth.users (id, email) values
  ('ab730000-0000-4000-8000-000000000001', 'catalog-owner@example.test'),
  ('ab730000-0000-4000-8000-000000000002', 'catalog-member@example.test'),
  ('ab730000-0000-4000-8000-000000000003', 'catalog-outsider@example.test');
insert into public.organizations (id, name, slug) values
  ('ab730000-0000-4000-8000-000000000011', 'Catalog only', 'catalog-only-test'),
  ('ab730000-0000-4000-8000-000000000012', 'Other catalog', 'other-catalog-test');
insert into public.organization_members (organization_id, user_id, role) values
  ('ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000001', 'owner'),
  ('ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000002', 'member'),
  ('ab730000-0000-4000-8000-000000000012', 'ab730000-0000-4000-8000-000000000003', 'manager');

set local role service_role;
select workspace_product_test.ok(public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000001',
  'ab730000-0000-4000-8000-000000000021', 0, 'Arc vessel', 'Hand glazed', 'Ceramics', '$24', false
) = 1, 'first product needs no website, provider or subscription');
select workspace_product_test.reject($q$select public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000002',
  'ab730000-0000-4000-8000-000000000021', 1, 'Changed', '', '', '', false
)$q$, '42501', 'regular members cannot mutate through the server writer');
select workspace_product_test.reject($q$select public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000012', 'ab730000-0000-4000-8000-000000000003',
  'ab730000-0000-4000-8000-000000000021', 0, 'Foreign duplicate', '', '', '', false
)$q$, 'PT409', 'a competing organization cannot claim an existing product UUID');
select workspace_product_test.ok(public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000001',
  'ab730000-0000-4000-8000-000000000021', 1, 'Arc vessel', 'Hand glazed', 'Ceramics', '$28', false,
  'ab730000-0000-4000-8000-000000000011/ab730000-0000-4000-8000-000000000021/ab730000-0000-4000-8000-000000000031.webp', 100
) = 2, 'an authorized owner can attach a private photo and update the price');
select workspace_product_test.reject($q$select public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000001',
  'ab730000-0000-4000-8000-000000000021', 1, 'Stale title', '', '', '', false
)$q$, 'PT409', 'a stale revision cannot overwrite a saved edit');
select workspace_product_test.reject($q$select public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000001',
  'ab730000-0000-4000-8000-000000000021', 2, 'Arc vessel', '', '', '', false,
  'ab730000-0000-4000-8000-000000000012/ab730000-0000-4000-8000-000000000021/ab730000-0000-4000-8000-000000000031.webp', 100
)$q$, '23514', 'a photo path from another workspace is rejected');
select workspace_product_test.ok(public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000001',
  'ab730000-0000-4000-8000-000000000021', 2, 'Arc vessel', 'Hand glazed', 'Ceramics', '$28', true,
  'ab730000-0000-4000-8000-000000000011/ab730000-0000-4000-8000-000000000021/ab730000-0000-4000-8000-000000000031.webp', 100
) = 3, 'archive keeps the product identity and increases the revision');
reset role;

set local role anon;
select workspace_product_test.reject('select 1 from public.workspace_products', '42501', 'anonymous reads are refused');
reset role;
select set_config('request.jwt.claim.sub', 'ab730000-0000-4000-8000-000000000003', true);
set local role authenticated;
select workspace_product_test.ok(not exists (select 1 from public.workspace_products), 'another organization sees no catalog rows');
select set_config('request.jwt.claim.sub', 'ab730000-0000-4000-8000-000000000002', true);
select workspace_product_test.ok((select price_label = '$28' and archived_at is not null from public.workspace_products), 'a team member can read the saved product');
select workspace_product_test.reject('update public.workspace_products set title = ''Bypassed''', '42501', 'clients cannot write directly');
select workspace_product_test.reject($q$select public.save_workspace_product(
  'ab730000-0000-4000-8000-000000000011', 'ab730000-0000-4000-8000-000000000001',
  'ab730000-0000-4000-8000-000000000021', 3, 'Forged owner', '', '', '', false
)$q$, '42501', 'clients cannot invoke the trusted writer with an impersonated owner');
reset role;
select workspace_product_test.ok((select public = false from storage.buckets where id = 'workspace-product-photos'), 'catalog originals are private');
rollback;
