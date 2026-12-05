import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { structuredAcquisitionVariant } from "../express/acquisition-site";
import { runtimeManifest } from "../professional/workspace";
import { parseExpressDraft } from "../express/document";

export async function structuredLabFixture() {
  const sample = JSON.parse(readFileSync("docs/express/creator-variants/luxe.site.json", "utf8"));
  const page = sample.pages[0], hero = page.sections[0];
  page.sections = [hero];
  page.slots = { navigation: {mode: "omit"}, footer: {mode: "omit"} };
  delete hero.contextualActions;
  hero.content = {
    ...hero.content,
    title: "{{vigil.business_name}}",
    eyebrow: "{{vigil.category}}",
    description: "{{vigil.description}}",
    reference: "Creator studio",
    caption: "Selected work and partnerships",
    action: { label: "About this studio", href: "#opening" },
  };
  return {
    kind: "site" as const, site: sample, variant: "Luxe concept edition", industry: "Creator",
    example: "Preview studio", description: "An inquiry concept", accent: "#665950",
    engineVersion: (await runtimeManifest()).version,
    acquisition: {
      vertical: "creator", capabilities: ["inquiry" as const], styles: ["editorial"],
      required_fields: ["description" as const],
    },
  };
}

describe("Structured Design Engine acquisition", () => {
  it("exports a published Luxe-derived design using the pinned runtime, embedded assets and typed bindings", async () => {
    const parsed = parseExpressDraft(await structuredLabFixture(), undefined, true);
    if (parsed.kind !== "site") throw Error("Expected structured Lab draft");
    const entry = await structuredAcquisitionVariant("creator-concept", parsed);
    expect(entry).toMatchObject({
      id: "creator-concept", format: "site", status: "published", eligible: true,
      required_fields: ["business_name", "description"],
    });
    expect(entry?.html).toContain("<!-- vigil:business_name -->");
    expect(entry?.html).toContain("<!-- vigil:description -->");
    expect(entry?.html).toContain("data:image/webp;base64,");
    expect(entry?.html).toContain("data:font/woff2;base64,");
    expect(entry?.html).not.toMatch(/<(script|form)\b|Muse Bennett/);
    expect(await structuredAcquisitionVariant("creator-concept", parsed)).toEqual(entry);
  });

  it("holds an unreviewed or stale structured variant outside the catalogue", async () => {
    const draft = await structuredLabFixture();
    expect(await structuredAcquisitionVariant("creator", { ...draft, acquisition: undefined })).toBeNull();
    await expect(structuredAcquisitionVariant("creator", {
      ...draft, engineVersion: "v1-00000000000000000000",
    })).rejects.toThrow(/Republish/);
  });
});
