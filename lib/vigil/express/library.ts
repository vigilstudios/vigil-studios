import { structuredAcquisitionVariant } from "./acquisition-site";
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
  .order("slug");
 if (error) throw error;
 const entries = [];
 for (const { slug, published } of data ?? []) {
  if (!slug || !published || typeof published !== "object" || Array.isArray(published)) continue;
  try {
   const entry = published.kind === "html" && typeof published.html === "string"
    ? acquisitionVariant(slug, published.html)
    : published.kind === "site" && published.acquisition
     ? await structuredFromPublished(slug, published)
     : null;
   if (entry) entries.push(entry);
  } catch {
   // Malformed or incompatible published revisions remain outside acquisition.
   continue;
  }
 }
 return entries;
}

async function structuredFromPublished(slug: string, published: unknown) {
 const draft = parseExpressDraft(published);
 return draft.kind === "site" ? structuredAcquisitionVariant(slug, draft) : null;
}
