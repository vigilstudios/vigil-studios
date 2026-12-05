import { createHash } from "node:crypto";
import { z } from "zod";

export const MAX_ACQUISITION_HTML_BYTES = 64 * 1024;
const capabilities = z.enum(["inquiry", "services", "menu", "booking-preview", "catalog"]);
const fields = z.enum(["business_name", "category", "locality", "description", "services"]);
const tags = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
export const acquisitionMetadata = z.object({
  vertical: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
  capabilities: z.array(capabilities).min(1).max(5),
  styles: z.array(tags).max(12).default([]),
  required_fields: z.array(fields).max(5).default([]),
}).strict();

export function acquisitionVariant(slug: string, html: string) {
  const comments = [...html.matchAll(/<!--\s*vigil-acquisition\s+([\s\S]*?)\s*-->/g)];
  if (!comments.length) return null;
  if (comments.length !== 1 || Buffer.byteLength(html) > MAX_ACQUISITION_HTML_BYTES) {
    throw new Error("A Lead Gen shell needs one metadata comment and at most 64 KiB of HTML.");
  }
  const options = acquisitionMetadata.parse(JSON.parse(comments[0][1]));
  const source = html.replace(comments[0][0], "");
  const bound = [...source.matchAll(/<!--\s*vigil:([a-z_]+)\s*-->([^<>]*)<!--\s*\/vigil\s*-->/g)]
    .map(match => fields.parse(match[1]));
  const needed = [...new Set(["business_name" as const, ...options.required_fields])];
  if (options.capabilities.some(capability => ["catalog", "menu", "services"].includes(capability))
      && !needed.includes("services")) {
    needed.push("services");
  }
  if (!needed.every(field => bound.includes(field))) {
    throw new Error("Add a Lead Gen text binding for each required field.");
  }
  if (!source.includes("<head>") || !source.includes("<body>") ||
      /<(?:script|base|iframe|object|embed|form)\b|\bhttp-equiv\s*=/i.test(source)) {
    throw new Error("Lead Gen shells need a head and body and cannot contain active embeds or forms.");
  }
  return {
    id: slug,
    revision: createHash("sha256").update(html).digest("hex"),
    format: "html" as const, status: "published" as const, eligible: true as const,
    ...options,
    required_fields: needed,
    html,
  };
}

export type AcquisitionMetadata = z.infer<typeof acquisitionMetadata>;
