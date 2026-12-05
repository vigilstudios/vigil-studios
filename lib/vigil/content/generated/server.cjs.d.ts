import type {SiteDefinition} from '@/design-engine/site/model';
import type {ProductInquiryContext} from "@/design-engine/forms/ProductInquiry";
export function renderPage(site:SiteDefinition,pageId:string,contactEndpoint:string,productInquiry?:ProductInquiryContext):string;
