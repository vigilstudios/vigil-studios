import { acquisitionVariant } from "./acquisition";
import "server-only";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { DbClient } from "@/lib/vigil/types";
import { catalogEntry, parseExpressDraft } from "./document";

export async function publishedExpressTemplates(client?: DbClient) {
 if (!client && !getPublicSupabaseEnv()) return [];
 const { data, error } = await (client ?? await createClient()).from("published_express_variants").select("slug,published").order("sort_order").order("slug");
 if (error) throw error;
 return (data ?? []).flatMap(row => row.slug && row.published ? [catalogEntry(row.slug, parseExpressDraft(row.published))] : []);
}
export async function publishedExpressVariant(slug: string, client?: DbClient) {
 if (!client && !getPublicSupabaseEnv()) return null;
 const { data, error } = await (client ?? await createClient()).from("published_express_variants").select("published").eq("slug", slug).maybeSingle();
 if (error) throw error;
 return data?.published ? parseExpressDraft(data.published) : null;
}
export async function isPublishedExpressSlug(slug: string, client?: DbClient): Promise<boolean> {
 return Boolean(await publishedExpressVariant(slug, client));
}

/** The public projection already excludes drafts and archived variants. */
export async function publishedAcquisitionVariants(client?: DbClient) {
 if (!client && !getPublicSupabaseEnv()) return [];
 const { data, error } = await (client ?? await createClient())
  .from("published_express_variants").select("slug,published")
  .eq("published->>kind", "html").like("published->>html", "%vigil-acquisition%").order("slug");
 if (error) throw error;
 return (data ?? []).flatMap(({ slug, published }) => {
  if (!slug || !published || typeof published !== "object" || Array.isArray(published) ||
      typeof published.html !== "string") return [];
  try {
   const entry = acquisitionVariant(slug, published.html);
   return entry ? [entry] : [];
  } catch {
   // Historical imports may predate validation. Omit any invalid opt-in.
   return [];
  }
 });
}
