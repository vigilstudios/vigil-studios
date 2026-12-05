/* eslint-disable @next/next/no-img-element -- Tenant-authorized signed media. */
import type {SpotlightProduct} from '@/lib/vigil/products/inquiries';
import type {HubLink} from './LeadHubView';
import {leadHubHref,type LeadFilters} from '@/lib/vigil/leads/presentation';
import {productHref} from '@/lib/vigil/products/contract';
import {Package,ArrowUpRight} from 'lucide-react';
export function ProductSpotlight({products,Link,filters,selected=false}:{products:SpotlightProduct[];Link:HubLink;filters:LeadFilters;selected?:boolean}){
 if(!products.length)return selected?<section className="lead-spotlight"><div className="lead-spotlight-copy"><h2>No accessible product linked</h2><p>This inquiry has no product context available to this workspace.</p></div></section>:null;
 return <>{products.map(p=><section className="lead-spotlight" key={`${p.collectionId}:${p.productId}:${p.variantId??''}`}><div className="lead-spotlight-photo">{p.image?<img src={p.image} alt={p.title}/>:<Package size={38} aria-hidden/>}<span>{selected?'PRODUCT IN THIS INQUIRY':'MOST ENQUIRED ABOUT'}</span></div><div className="lead-spotlight-copy"><small>{filters.period==='today'?'Today':filters.period==='7d'?'Last 7 days':filters.period==='30d'?'Last 30 days':'All time'}</small><h2>{p.title}</h2>{p.variantLabel&&<p>{p.variantLabel}</p>}{p.historicalTitle&&p.historicalTitle!==p.title&&<p>Asked about as {p.historicalTitle}</p>}{p.count!==null&&<span className="lead-spotlight-count"><ArrowUpRight size={13}/>{p.count} inquiries</span>}{!p.available&&<p>Archived or unavailable. Original inquiry context retained.</p>}<div className="lead-spotlight-actions">{p.bookingHref&&<Link href={p.bookingHref}>Check availability</Link>}{p.available&&<Link href={productHref(p.collectionId,p.productId)}>View product</Link>}<Link href={leadHubHref({...filters,view:'inbox',product:p.productId,collection:p.collectionId,q:'',status:'',source:'',page:1})}>View inquiries</Link></div></div></section>)}</>;
}
