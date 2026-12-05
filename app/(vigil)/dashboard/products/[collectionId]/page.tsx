import {DashboardHeading} from "@/components/vigil/DashboardHeading";
import {ProductBookingLink} from '@/components/vigil/ProductBookingLink';
import {randomUUID} from 'node:crypto';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireOrgContext} from '@/lib/vigil/auth/session';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
import {getProductWorkspace} from '@/lib/vigil/products/service';
import {mediaPreviews} from '@/lib/vigil/content/media';
import {standaloneMediaPreviews} from '@/lib/vigil/content/preview';
import {featuredPolicy} from '@/lib/vigil/content/featured';
import {CollectionEditor} from '@/components/vigil/CollectionEditor';
import {saveProductCollection} from '@/lib/vigil/actions/products';
import '../products.css';
import '../../content/content.css';
export default async function ProductCollection({params,searchParams}:{params:Promise<{collectionId:string;productId?:string}>;searchParams?:Promise<Record<string,string|string[]|undefined>>}){const [{collectionId,productId},query]=await Promise.all([params,searchParams]);const ctx=await requireOrgContext('/dashboard/products');const client=await createClient();const {data:c,error}=await client.from('website_content_collections').select('website_id').eq('id',collectionId).eq('organization_id',ctx.organization.id).eq('module','products').maybeSingle();if(error||!c)notFound();const workspace=await getProductWorkspace(c.website_id),collection=workspace.collections.find(c=>c.id===collectionId);if(!collection||!workspace.site||productId&&!collection.records.some(r=>r.id===productId))notFound();const site=workspace.site;const previews={...await mediaPreviews(createAdminClient(),site.id,ctx.organization.id,collection.records),...standaloneMediaPreviews(collection.binding.adapter==='standalone'?collection.records:[],site)};
 const addingProduct=!productId&&query?.add==='1'&&workspace.canWrite;
 const product=collection.records.find(record=>record.id===productId&&!record.deleted);
 const bookingAccess=product&&process.env.VIGIL_BOOKINGS_ENABLED==='true'?await client.rpc('booking_eligible',{p_website:site.id}):null;
 const [bookingResources, bookingLink] = product && bookingAccess?.data === true
  ? await Promise.all([
    client.from('booking_resources').select('id,name').eq('website_id', site.id)
      .eq('organization_id', ctx.organization.id).eq('active', true),
    client.from('product_booking_resources').select('resource_id').eq('collection_id', collectionId)
      .eq('product_id', product.id).eq('organization_id', ctx.organization.id).maybeSingle(),
  ])
  : [{ data: [] }, { data: null }];
 return <div className="products-hub"><DashboardHeading title={collection.binding.label} description="Edit your catalog, save a draft, then publish to your website." actions={<Link href={`/dashboard/products?website=${site.id}`} className="lead-button">← Product catalog</Link>}/><CollectionEditor key={`${collection.id}:${addingProduct?'add':productId??'list'}`} collection={{id:collection.id,key:collection.binding.key,module:'products',label:collection.binding.label,records:collection.records,publishedRecords:collection.publishedRecords,revision:collection.revision,publishedRevision:collection.publishedRevision,editableFields:collection.config.editableFields,featuredPolicy:featuredPolicy(collection.config,'products',collection.binding.adapter),maxMedia:collection.config.maxMedia??(collection.binding.adapter==='professional'?1:30),deliveryPending:collection.config.deliveryPending,primaryMediaOnly:collection.config.primaryMediaOnly}} website={site.id} canWrite={workspace.canWrite} previews={previews} persist={saveProductCollection} initialActive={productId} initialNewProduct={addingProduct?randomUUID():undefined}/>{productId&&product&&Boolean(bookingResources.data?.length)&&<ProductBookingLink collectionId={collectionId} productId={productId} websiteId={site.id} resourceId={bookingLink.data?.resource_id??''} resources={bookingResources.data??[]} canWrite={workspace.canWrite}/>}
{productId&&<ProductInquiries collectionId={collectionId} productId={productId} org={ctx.organization.id}/>}</div>;
}
async function ProductInquiries({collectionId,productId,org}:{collectionId:string;productId:string;org:string}){const client=await createClient();const {data,count,error}=await client.from('leads').select('id,contact,received_at',{count:'exact'}).eq('organization_id',org).contains('metadata',{products:[{collectionId,productId}]}).order('received_at',{ascending:false}).limit(4);if(error)throw error;return <section className="products-panel"><h2>Customer inquiries <span>{count??0}</span></h2><p>All time. Replies, notes and status changes stay in Lead Hub.</p>{data?.map(lead=><p key={lead.id}><Link href={`/dashboard/leads/${lead.id}`}>{(lead.contact as {name?:string}).name||'Website visitor'}</Link></p>)}<Link href={`/dashboard/leads?collection=${collectionId}&product=${productId}`}>View inquiries →</Link></section>;}
