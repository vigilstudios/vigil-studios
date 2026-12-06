begin;
create schema product_test;
create function product_test.ok(value boolean,label text) returns void language plpgsql as $$begin if value is distinct from true then raise exception 'FAIL: %',label;end if;raise notice 'ok - products: %',label;end$$;
create function product_test.fails(command text,label text) returns void language plpgsql as $$begin begin execute command;exception when others then raise notice 'ok - products: % (refused)',label;return;end;raise exception 'FAIL: % was permitted',label;end$$;
grant usage on schema product_test to authenticated,service_role;grant execute on all functions in schema product_test to authenticated,service_role;
insert into auth.users(id,email) values('da000000-0000-4000-8000-000000000001','products-owner@example.test'),('da000000-0000-4000-8000-000000000002','products-other@example.test'),('da000000-0000-4000-8000-000000000003','products-member@example.test');
insert into public.organizations(id,name,slug) values('da000000-0000-4000-8000-000000000011','Products A','products-a'),('da000000-0000-4000-8000-000000000012','Products B','products-b');
insert into public.organization_members(organization_id,user_id,role,status) values('da000000-0000-4000-8000-000000000011','da000000-0000-4000-8000-000000000001','owner','active'),('da000000-0000-4000-8000-000000000012','da000000-0000-4000-8000-000000000002','owner','active'),('da000000-0000-4000-8000-000000000011','da000000-0000-4000-8000-000000000003','member','active');
insert into public.projects(id,organization_id,name,kind) values
('da000000-0000-4000-8000-000000000031','da000000-0000-4000-8000-000000000011','Pro Basic','professional'),
('da000000-0000-4000-8000-000000000032','da000000-0000-4000-8000-000000000011','Express Basic','express'),
('da000000-0000-4000-8000-000000000033','da000000-0000-4000-8000-000000000011','Express Care','express'),
('da000000-0000-4000-8000-000000000034','da000000-0000-4000-8000-000000000011','Pro Care','professional'),
('da000000-0000-4000-8000-000000000035','da000000-0000-4000-8000-000000000012','Growth Priority','custom');
insert into public.websites(id,organization_id,project_id,name,status) select replace(p.id::text,'00000000003','00000000002')::uuid,p.organization_id,p.id,p.name,'live' from public.projects p where p.id::text like 'da%';
insert into public.subscriptions(organization_id,website_id,plan_id,status,current_period_end) select w.organization_id,w.id,(select id from public.plans where code=case right(w.id::text,1) when '1' then 'basic' when '2' then 'basic' when '5' then 'priority' else 'care' end),'active',now()+interval '30 days' from public.websites w where w.id::text like 'da%';
insert into public.website_content_collections(id,website_id,organization_id,key,module,label,page_id,section_id,field,adapter,draft,published,published_revision)
select replace(w.id::text,'00000000002','00000000004')::uuid,w.id,w.organization_id,'catalog','products','Catalog','shop','shop','products','standalone','[{"id":"da000000-0000-4000-8000-000000000051","slug":"sample-item","data":{"title":"Original title","description":"Test listing","category":"Examples","priceLabel":"$10","link":"https://example.com/buy","providerRef":"","media":[]},"deleted":false,"featured":false}]'::jsonb,'[{"id":"da000000-0000-4000-8000-000000000051","slug":"sample-item","data":{"title":"Original title","description":"Test listing","category":"Examples","priceLabel":"$10","link":"https://example.com/buy","providerRef":"","media":[]},"deleted":false,"featured":false}]'::jsonb,1 from public.websites w where w.id::text like 'da%';
select product_test.ok((vigil.product_access('da000000-0000-4000-8000-000000000021')->>'native')::boolean,'Professional Basic gets native catalog');
select product_test.ok(not (vigil.product_access('da000000-0000-4000-8000-000000000021')->>'commerce')::boolean,'Professional Basic is not Commerce Pro');
select product_test.ok(not (vigil.product_access('da000000-0000-4000-8000-000000000022')->>'native')::boolean,'Express Basic cannot borrow another website subscription');
select product_test.ok(not (vigil.product_access('da000000-0000-4000-8000-000000000022')->>'catalog')::boolean,'Express Basic fails the package gate even in a workspace with another eligible website');
select product_test.ok((vigil.product_access('da000000-0000-4000-8000-000000000023')->>'native')::boolean and not (vigil.product_access('da000000-0000-4000-8000-000000000023')->>'commerce')::boolean,'Express Care is Lite only');
select product_test.ok((vigil.product_access('da000000-0000-4000-8000-000000000024')->>'commerce')::boolean,'Professional Care gets Commerce Pro eligibility');
select product_test.ok((vigil.product_access('da000000-0000-4000-8000-000000000025')->>'virtue')::boolean and not (vigil.product_access('da000000-0000-4000-8000-000000000025')->>'inventory')::boolean,'Growth website Priority subscription eligible Virtue; unshipped operations remain off');
update public.website_content_collections set enabled=false where website_id='da000000-0000-4000-8000-000000000021';
select product_test.ok((vigil.product_access('da000000-0000-4000-8000-000000000021')->>'catalog')::boolean and not (vigil.product_access('da000000-0000-4000-8000-000000000021')->>'native')::boolean,'Professional Basic can prepare a private catalog before a product list is connected');
update public.website_content_collections set enabled=true where website_id='da000000-0000-4000-8000-000000000021';
insert into vigil.legacy_product_access(website_id,organization_id,reason) values('da000000-0000-4000-8000-000000000022','da000000-0000-4000-8000-000000000011','Verified test legacy entitlement');
select product_test.ok((vigil.product_access('da000000-0000-4000-8000-000000000022')->>'native')::boolean,'verified legacy access retained');
select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000001","role":"authenticated"}',true);set local role authenticated;
select product_test.ok((select count(*)=4 from public.website_content_collections),'catalog RLS exposes only this tenant and permitted websites');
select product_test.fails($q$select public.website_product_access('da000000-0000-4000-8000-000000000025')$q$,'foreign direct capability request denied');
select product_test.fails($q$select public.save_product_checkout_shipping('da000000-0000-4000-8000-000000000021','da000000-0000-4000-8000-000000000011',500,0)$q$,'Products Lite cannot configure checkout shipping');
select product_test.fails($q$select public.save_product_checkout_shipping('da000000-0000-4000-8000-000000000025','da000000-0000-4000-8000-000000000011',500,0)$q$,'foreign shipping rate write denied');
select product_test.ok(public.save_product_checkout_shipping('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011',695,0)=1,'Commerce Pro owner can configure a flat rate');
select product_test.ok((select amount_cents=695 from public.product_checkout_shipping),'configured shipping uses exact cents');
select product_test.fails($q$select public.save_product_checkout_shipping('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011',700,0)$q$,'stale shipping update denied');
select product_test.fails($q$select public.save_product_checkout_shipping('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011',-1,1)$q$,'negative shipping rate denied');
insert into public.workspace_brands(organization_id,primary_color) values('da000000-0000-4000-8000-000000000011','#ffffff');
select product_test.fails($q$insert into public.workspace_brands(organization_id,primary_color) values('da000000-0000-4000-8000-000000000012','#000000')$q$,'foreign brand writes denied');
select product_test.ok((select count(*)=1 from public.workspace_brands),'brand read scoped');
reset role;select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000003","role":"authenticated"}',true);set local role authenticated;
with changes as(update public.workspace_brands set primary_color='#000000' returning *)select product_test.ok((select count(*)=0 from changes),'ordinary member cannot change brand');
select product_test.fails($q$select public.save_product_checkout_shipping('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011',500,1)$q$,'ordinary member cannot change checkout shipping');
reset role;select set_config('request.jwt.claims','{"role":"service_role"}',true);set local role service_role;
select product_test.fails($q$select public.save_website_content('da000000-0000-4000-8000-000000000041',1,'[]','draft','da000000-0000-4000-8000-000000000003')$q$,'member cannot write catalog through service RPC');
select public.save_website_content('da000000-0000-4000-8000-000000000041',1,(select draft from public.website_content_collections where id='da000000-0000-4000-8000-000000000041'),'draft','da000000-0000-4000-8000-000000000001');
select product_test.fails($q$select public.save_website_content('da000000-0000-4000-8000-000000000041',1,'[]','draft','da000000-0000-4000-8000-000000000001')$q$,'stale revision rejected without overwriting');
insert into public.website_contact_settings(website_id,organization_id,enabled,notification_email,allowed_origins) values('da000000-0000-4000-8000-000000000021','da000000-0000-4000-8000-000000000011',true,'owner@example.test',array['https://products.example.com']);
select public.capture_product_website_lead('da000000-0000-4000-8000-000000000021','https://products.example.com','da000000-0000-4000-8000-000000000061',repeat('a',64),'{"name":"Local test visitor","email":"visitor@example.test"}','Product inquiry','inquiries','https://products.example.com/shop','[{"collectionId":"da000000-0000-4000-8000-000000000041","productId":"da000000-0000-4000-8000-000000000051"}]');
select product_test.ok((select metadata->'products'->0->>'title'='Original title' from public.leads where submission_key='da000000-0000-4000-8000-000000000061'),'real capture stores trusted inquiry snapshot');
select product_test.fails($q$select public.capture_product_website_lead('da000000-0000-4000-8000-000000000021','https://products.example.com','da000000-0000-4000-8000-000000000062',repeat('b',64),'{"name":"Test visitor","email":"visitor@example.test"}','Product inquiry','inquiries','https://products.example.com/shop','[{"collectionId":"da000000-0000-4000-8000-000000000045","productId":"da000000-0000-4000-8000-000000000051"}]')$q$,'foreign product injection rejected');
update public.website_content_collections set published=jsonb_set(published,'{0,data,title}','"Renamed"') where id='da000000-0000-4000-8000-000000000041';
select public.capture_product_website_lead('da000000-0000-4000-8000-000000000021','https://products.example.com','da000000-0000-4000-8000-000000000061',repeat('a',64),'{"name":"Local test visitor","email":"visitor@example.test"}','Product inquiry','inquiries','https://products.example.com/shop','[{"collectionId":"da000000-0000-4000-8000-000000000041","productId":"da000000-0000-4000-8000-000000000051"}]');
select product_test.ok((select count(*)=1 and min(metadata->'products'->0->>'title')='Original title' from public.leads where website_id='da000000-0000-4000-8000-000000000021'),'retry deduplicates and keeps original snapshot');
select public.capture_website_lead('da000000-0000-4000-8000-000000000021','https://products.example.com','da000000-0000-4000-8000-000000000063',repeat('c',64),'{"name":"General visitor","email":"visitor@example.test"}','Original title mentioned in general message','inquiries','https://products.example.com/contact');
select product_test.ok((select not metadata ? 'products' from public.leads where submission_key='da000000-0000-4000-8000-000000000063'),'general inquiry never guessed from message');
reset role;select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000001","role":"authenticated"}',true);set local role authenticated;
select product_test.ok((select inquiries=1 from public.product_inquiry_counts('da000000-0000-4000-8000-000000000011')),'spotlight counts authoritative associations');
select product_test.ok((select count(*)=0 from public.product_inquiry_counts('da000000-0000-4000-8000-000000000011',now()+interval '1 day')),'period filter applies to counts');
update public.leads set status='contacted',read_at=now() where submission_key='da000000-0000-4000-8000-000000000061';
select product_test.ok((select status='contacted' and read_at is not null from public.leads where submission_key='da000000-0000-4000-8000-000000000061'),'existing lead actions and statuses retained');
reset role;select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000002","role":"authenticated"}',true);set local role authenticated;
select product_test.ok((select count(*)=0 from public.product_inquiry_counts('da000000-0000-4000-8000-000000000011')),'foreign counts cannot reveal inquiries');
reset role;
-- Real variant snapshots come from an exact website export and count once per inquiry.
update public.website_content_collections set config='{"sourceIds":{"da000000-0000-4000-8000-000000000051":"actual-product"}}'
 where id='da000000-0000-4000-8000-000000000041';
insert into public.website_content_runtimes(id,website_id,organization_id,engine_version,binding_keys,site_definition) values
('da000000-0000-4000-8000-000000000071','da000000-0000-4000-8000-000000000021','da000000-0000-4000-8000-000000000011','v1-test',array['catalog'],
 '{"pages":[{"id":"page-shop","sections":[{"id":"range","component":"commerce.option-atelier","contentHub":{"product":{"catalogue":"catalog"}},"content":{"product":{"productId":"actual-product"},"options":[{"id":"finish","name":"Finish","values":[{"id":"wood","label":"Natural oak"},{"id":"black","label":"Matte black"}]}],"variants":[{"id":"oak","optionValues":{"finish":"wood"}},{"id":"matte","optionValues":{"finish":"black"}}]}}]}]}');
select set_config('request.jwt.claims','{"role":"service_role"}',true);set local role service_role;
select public.capture_product_website_lead('da000000-0000-4000-8000-000000000021','https://products.example.com','da000000-0000-4000-8000-000000000064',repeat('d',64),'{"name":"Local test visitor","email":"visitor@example.test"}','Two variants','product-inquiry','https://products.example.com/shop','[{"collectionId":"da000000-0000-4000-8000-000000000041","productId":"da000000-0000-4000-8000-000000000051","variantId":"oak"},{"collectionId":"da000000-0000-4000-8000-000000000041","productId":"da000000-0000-4000-8000-000000000051","variantId":"matte"}]','da000000-0000-4000-8000-000000000071');
select product_test.ok((select metadata->'products'->0->>'variantLabel'='Finish: Natural oak' and metadata->'products'->1->>'variantLabel'='Finish: Matte black' from public.leads where submission_key='da000000-0000-4000-8000-000000000064'),'multi-variant capture resolves human labels from its export');
select product_test.ok((select inquiries=2 from public.product_inquiry_counts('da000000-0000-4000-8000-000000000011')),'multiple variants in the same inquiry count once');
select product_test.ok((select count(*)=1 from public.provisioning_jobs where idempotency_key='lead.notify:'||(select id from public.leads where submission_key='da000000-0000-4000-8000-000000000064')),'linked capture creates one real outbox job');
select product_test.fails($q$select public.capture_product_website_lead('da000000-0000-4000-8000-000000000021','https://products.example.com','da000000-0000-4000-8000-000000000065',repeat('e',64),'{"name":"Local test visitor","email":"visitor@example.test"}','Invalid variant','product-inquiry','https://products.example.com/shop','[{"collectionId":"da000000-0000-4000-8000-000000000041","productId":"da000000-0000-4000-8000-000000000051","variantId":"made-up"}]','da000000-0000-4000-8000-000000000071')$q$,'unpublished variant refused');
select product_test.ok(not exists(select 1 from public.leads where submission_key='da000000-0000-4000-8000-000000000065'),'invalid variant rolls back capture and outbox');

-- Both linked store IDs and OAuth credentials are unavailable to ordinary clients.
select product_test.ok(public.reserve_shopify_connection('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011','catalog-test.myshopify.com','da000000-0000-4000-8000-000000000081'),'Commerce-eligible site can reserve its store binding');
select product_test.ok(not public.reserve_shopify_connection('da000000-0000-4000-8000-000000000025','da000000-0000-4000-8000-000000000012','catalog-test.myshopify.com','da000000-0000-4000-8000-000000000082'),'another workspace cannot claim the same store');
select product_test.ok(not public.reserve_shopify_connection('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011','catalog-test.myshopify.com','da000000-0000-4000-8000-000000000082'),'another callback cannot exchange in parallel');
update public.shopify_credentials set sealed_tokens='fixture-envelope',connected_at=now()-interval '1 day';
select public.record_shopify_uninstall('catalog-test.myshopify.com','test-delivery',now());
select product_test.ok((select sealed_tokens is null and lease_id is null from public.shopify_credentials),'uninstall clears encrypted tokens and cancels leases');
update public.shopify_credentials set sealed_tokens='new-fixture-envelope',connected_at=now();
select public.record_shopify_uninstall('catalog-test.myshopify.com','test-delivery',now());
select public.record_shopify_uninstall('catalog-test.myshopify.com','older-delivery',now()-interval '1 day');
select product_test.ok((select sealed_tokens='new-fixture-envelope' from public.shopify_credentials),'duplicate and older uninstall events leave reconnection intact');

reset role;
insert into public.booking_settings(website_id,organization_id,minimum_notice) values
('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011',0),
('da000000-0000-4000-8000-000000000025','da000000-0000-4000-8000-000000000012',0);
insert into public.booking_resources(id,website_id,organization_id,name,hours) values
('da000000-0000-4000-8000-000000000084','da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011','Product fitting room',
 jsonb_build_array(jsonb_build_object('day',extract(dow from current_date+1),'start','12:00','end','13:00'))),
('da000000-0000-4000-8000-000000000085','da000000-0000-4000-8000-000000000025','da000000-0000-4000-8000-000000000012','Foreign room','[]');
insert into public.booking_services(website_id,organization_id,resource_id,name,duration,mode,active)
values('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011','da000000-0000-4000-8000-000000000084','Product fitting',30,'instant',true);
insert into public.booking_blocks(website_id,organization_id,resource_id,starts_at,ends_at)
values('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000011','da000000-0000-4000-8000-000000000084',
 ((current_date+1)+time '12:45') at time zone 'UTC',((current_date+1)+time '13:00') at time zone 'UTC');
select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000001","role":"authenticated"}',true);set local role authenticated;
select public.link_product_booking_resource('da000000-0000-4000-8000-000000000044','da000000-0000-4000-8000-000000000051','da000000-0000-4000-8000-000000000084');
select product_test.ok((select count(*)=1 from public.product_booking_resources),'owner can link a same-website resource');
select product_test.ok((select count(*)=2 from public.booking_resource_availability('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000084',current_date+1)),'date availability accounts for service length and conflicting blocks');
select product_test.fails($q$select public.link_product_booking_resource('da000000-0000-4000-8000-000000000044','da000000-0000-4000-8000-000000000051','da000000-0000-4000-8000-000000000085')$q$,'foreign resource cannot be linked');
select product_test.fails($q$select * from public.shopify_credentials$q$,'Shopify credential storage is service-only');
reset role;select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000003","role":"authenticated"}',true);set local role authenticated;
select product_test.fails($q$select public.link_product_booking_resource('da000000-0000-4000-8000-000000000044','da000000-0000-4000-8000-000000000051',null)$q$,'member cannot change a product resource link');
reset role;select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000002","role":"authenticated"}',true);set local role authenticated;
select product_test.ok((select count(*)=0 from public.product_booking_resources),'foreign workspace cannot read product resource link');
select product_test.fails($q$select * from public.booking_resource_availability('da000000-0000-4000-8000-000000000024','da000000-0000-4000-8000-000000000084',current_date+1)$q$,'foreign workspace cannot query availability');
reset role;
update public.website_content_collections set draft=jsonb_set(draft,'{0,deleted}','true') where id='da000000-0000-4000-8000-000000000044';
select set_config('request.jwt.claims','{"sub":"da000000-0000-4000-8000-000000000001","role":"authenticated"}',true);set local role authenticated;
select product_test.ok((select count(*)=0 from public.product_booking_resources),'archived product hides its resource relationship');
select product_test.fails($q$select public.link_product_booking_resource('da000000-0000-4000-8000-000000000044','da000000-0000-4000-8000-000000000051','da000000-0000-4000-8000-000000000084')$q$,'archived product cannot be relinked');
reset role;
delete from public.website_content_collections where id='da000000-0000-4000-8000-000000000044';
select product_test.ok((select count(*)=0 from public.product_booking_resources),'deleting collection cascades its relationship');
reset role;
update public.subscriptions set status='canceled',current_period_end=now()-interval '1 day' where website_id='da000000-0000-4000-8000-000000000021';
select product_test.ok(not (vigil.product_access('da000000-0000-4000-8000-000000000021')->>'native')::boolean,'expired subscription removes management access');
select product_test.ok((select jsonb_array_length(published)=1 and revision=2 from public.website_content_collections where id='da000000-0000-4000-8000-000000000041'),'subscription changes retain publication and post-cutover drafts');
rollback;
