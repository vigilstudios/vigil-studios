import { ProductInquiryProvider, type ProductInquiryContext } from "../forms/ProductInquiry";
import { WebsiteBookingHost } from "../forms/WebsiteBookingHost";
import { WebsiteContactHost } from "../forms/WebsiteContactHost";
import { ActionBoundary } from "./ActionBoundary";
import { CompositionPreview } from "../composition/render";
import type { FontBindings } from "../foundations/typography/types";
import type { SiteDefinition } from "./model";
import { resolvePageComposition } from "./navigation";
/** Portable host boundary: the host mounts this against its own router and font/assets. */
export function SitePagePreview({ site, pageId, fonts, embedded = true, contactEndpoint, productInquiry }: { site: SiteDefinition; pageId: string; fonts?: FontBindings; embedded?: boolean; contactEndpoint?: string; productInquiry?: ProductInquiryContext }) {
  const composition = resolvePageComposition(site, pageId);
  return <WebsiteBookingHost contactEndpoint={contactEndpoint} preview={!contactEndpoint}><WebsiteContactHost endpoint={contactEndpoint} preview={!contactEndpoint}><ProductInquiryProvider context={productInquiry}><ActionBoundary site={site} composition={composition}><CompositionPreview composition={composition} fonts={fonts} embedded={embedded}/></ActionBoundary></ProductInquiryProvider></WebsiteContactHost></WebsiteBookingHost>;
}
