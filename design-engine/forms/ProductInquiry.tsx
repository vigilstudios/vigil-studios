"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { InquiryProduct } from "@/lib/vigil/contact/browser";
import { useSectionActions } from "../actions/ActionContext";
import { InquiryForm } from "./InquiryForm";


export type ProductInquiryBindings = Record<string, Record<string, InquiryProduct & { title: string }>>;
export type ProductInquiryContext = { bindings: ProductInquiryBindings; runtimeId: string };
const Context = createContext<ProductInquiryContext | null>(null);

export function ProductInquiryProvider({ context, children }: { context?: ProductInquiryContext; children: ReactNode }) {
  return <Context.Provider value={context ?? null}>{children}</Context.Provider>;
}

export function ProductInquiry({ productId, title, variantId }: { productId: string; title: string; variantId?: string | null }) {
  const context = useContext(Context);
  const { section } = useSectionActions();
  const product = section && context?.bindings[section.id]?.[productId];
  const [opened, setOpened] = useState(false);
  const [related, setRelated] = useState<InquiryProduct[]>([]);
  if (!context || !product || variantId === null) return null;
  const { collectionId, productId: recordId } = product;
  const seen = new Set([`${collectionId}:${recordId}`]);
  const otherProducts = Object.values(context.bindings).flatMap(Object.values).filter(item => {
    const key = `${item.collectionId}:${item.productId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 12);
  return (
    <details className="de-commerce-inquiry" onToggle={event=>{if(event.currentTarget.open)setOpened(true);}}>
      <summary>Ask about {title}</summary>
      {opened && otherProducts.length > 0 && <details className="de-commerce-inquiry-options">
        <summary>Add other products</summary>
        {otherProducts.map(({ collectionId, productId, title }) => {
          const selected = related.some(item => item.collectionId === collectionId && item.productId === productId);
          return <label key={`${collectionId}:${productId}`}>
            <input type="checkbox" checked={selected} disabled={!selected && related.length === 7}
              onChange={() => setRelated(items => selected
                ? items.filter(item => item.collectionId !== collectionId || item.productId !== productId)
                : [...items, { collectionId, productId }])} />
            {title}
          </label>;
        })}
      </details>}
      {opened && <InquiryForm
        products={[{ collectionId, productId: recordId, ...(variantId ? { variantId } : {}) }, ...related]}
        productRuntimeId={variantId ? context.runtimeId : undefined}
        config={{
          title: `Ask about ${title}`,
          submitLabel: "Send inquiry",
          successMessage: "Your inquiry was received.",
          unavailableMessage: "The contact form is unavailable.",
          submission: { mode: "host", integration: "product-inquiry" },
          fields: [
            { id: "name", label: "Name", type: "text", required: true, autocomplete: "name" },
            { id: "email", label: "Email", type: "email", required: true },
            { id: "message", label: "Message", type: "textarea", required: true },
          ],
        }}
      />}
    </details>
  );
}
