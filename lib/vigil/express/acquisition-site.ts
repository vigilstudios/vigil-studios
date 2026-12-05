import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { renderPage } from "@/lib/vigil/content/generated/server.cjs";
import { runtimeManifest } from "@/lib/vigil/professional/workspace";
import type { ExpressDraft } from "./document";

const bindings = ["business_name", "category", "locality", "description"] as const;
const token = /\{\{vigil\.([a-z_]+)\}\}/g;
const maxBytes = 2_500_000;
const publicRoot = () => path.join(process.cwd(), "public");
const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

async function portableStyles(version: string) {
  const manifest = await runtimeManifest(version);
  if (manifest.version !== version) throw new Error("The pinned Design Engine manifest is unavailable.");
  const load = async (filename: string) => {
    const file = manifest.files.find(entry => entry.path === filename);
    if (!file) throw new Error("A pinned Design Engine asset is unavailable.");
    const bytes = await readFile(path.join(publicRoot(), "design-engine-runtime", version, filename));
    if (hash(bytes) !== file.sha256) throw new Error("A Design Engine asset failed its integrity check.");
    return bytes;
  };
  const client = (await load("client.css")).toString();
  let fonts = (await load("fonts.css")).toString();
  for (const match of fonts.matchAll(/url\(\.\/([\w.-]+\.woff2)\)/g)) {
    fonts = fonts.replaceAll(match[0], `url(data:font/woff2;base64,${(await load(match[1])).toString("base64")})`);
  }
  return client + fonts;
}

async function portableMarkup(input: string) {
  let html = input.replace(/<link\b[^>]*\brel="preload"[^>]*\/>/g, "")
    .replace(/\s(?:srcSet|sizes)="[^"]*"/gi, "");
  if (/<(?:script|base|iframe|object|embed|form|video|audio)\b|\bhttp-equiv\s*=/i.test(html)) {
    throw new Error("Lead Gen structured variants need static sections without live forms or embeds.");
  }
  for (const match of [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)]) {
    if (match[0].startsWith("href=") && match[1].startsWith("#")) continue;
    if (!match[0].startsWith("src=") ||
        !/^\/(?:design-engine-[a-z0-9-]+|express-library-media)\/[a-zA-Z0-9_-]+\.(?:webp|jpg|jpeg|png|avif)$/.test(match[1])) {
      throw new Error("Use embedded Lab library images and internal section links in the prospect design.");
    }
    const bytes = await readFile(path.join(publicRoot(), match[1].slice(1)));
    const mimeType = path.extname(match[1]).slice(1).replace(/^jpg$/, "jpeg");
    html = html.replaceAll(match[0], `src="data:image/${mimeType};base64,${bytes.toString("base64")}"`);
  }
  const found = new Set<string>();
  html = html.split(/(<[^>]+>)/).map((part, index) => {
    if (index % 2) {
      if (part.includes("{{vigil.")) throw new Error("Prospect bindings belong in visible text.");
      return part;
    }
    return part.replaceAll(token, (_, field: string) => {
      if (!bindings.some(candidate => candidate === field)) {
        throw new Error("This structured prospect binding is unsupported.");
      }
      found.add(field);
      return `<!-- vigil:${field} -->Example<!-- /vigil -->`;
    });
  }).join("");
  return { html, found };
}

export async function structuredAcquisitionVariant(
  slug: string, draft: Extract<ExpressDraft, { kind: "site" }>,
) {
  const options = draft.acquisition;
  if (!options) return null;
  const version = draft.engineVersion;
  if (!version || (await runtimeManifest()).version !== version) {
    throw new Error("Republish this design with the current Design Engine before using it in Lead Gen.");
  }
  const page = draft.site.pages[0];
  const required = [...new Set(["business_name" as const, ...options.required_fields])];
  if (options.capabilities.some(capability => ["catalog", "menu", "services"].includes(capability))
      || required.includes("services")) {
    throw new Error("This structured renderer supports text bindings and inquiry concepts.");
  }
  const [markup, css] = await Promise.all([
    portableMarkup(renderPage(draft.site, page.id, "")), portableStyles(version),
  ]);
  if (!required.every(field => markup.found.has(field))) {
    throw new Error("Add each required prospect field to visible Design Engine copy.");
  }
  const title = "<!-- vigil:business_name -->Example<!-- /vigil -->";
  const source = '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    `<title>${title}</title><style>${css}body{margin:0}` +
    '.de-root{--de-accent:var(--vigil-primary,var(--vigil-template-accent)) !important;' +
    '--de-accent-foreground:var(--vigil-accent-foreground,var(--vigil-template-on-accent)) !important}' +
    '</style></head><body>' +
    `<!-- vigil-acquisition ${JSON.stringify(options)} -->` +
    markup.html.replaceAll("--de-accent:", "--vigil-template-accent:")
      .replaceAll("--de-accent-foreground:", "--vigil-template-on-accent:") +
    "</body></html>";
  if (Buffer.byteLength(source) > maxBytes) throw new Error("The structured prospect page exceeds the demo budget.");
  return {
    id: slug, revision: hash(source), format: "site" as const,
    status: "published" as const, eligible: true as const, ...options,
    required_fields: required, html: source,
  };
}
