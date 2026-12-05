import { describe, expect, it } from "vitest";
import { acquisitionVariant } from "../express/acquisition";
import { parseExpressDraft } from "../express/document";

const options = {
  vertical: "retail", capabilities: ["catalog"], styles: ["outdoor"], required_fields: ["locality"],
};
const shell = `<!doctype html><html><head><meta charset="utf-8"></head><body>
<!-- vigil-acquisition ${JSON.stringify(options)} -->
<h1><!-- vigil:business_name -->Example Outfitters<!-- /vigil --></h1>
<p><!-- vigil:locality -->Example Harbor<!-- /vigil --></p>
<ul><!-- vigil:services -->Trail clothing<!-- /vigil --></ul>
</body></html>`;
const draft = {
  variant: "Outfitters", industry: "Retail", example: "Example",
  description: "Catalog-first shell", accent: "#326C58", kind: "html", html: shell,
};

describe("Published Express acquisition contract", () => {
  it("keeps regular Express templates outside the acquisition catalogue", () => {
    expect(acquisitionVariant("customer", "<html>Existing template</html>")).toBeNull();
    expect(parseExpressDraft({ ...draft, html: "<html>Existing template</html>" }, undefined, true).kind)
      .toBe("html");
  });

  it("signs each published HTML revision and requires the catalog bindings", () => {
    expect(parseExpressDraft(draft, undefined, true).kind).toBe("html");
    const entry = acquisitionVariant("outfitters", shell);
    const update = acquisitionVariant("outfitters", shell.replace("Example Outfitters", "Outdoor Supply"));
    expect(entry).toMatchObject({
      id: "outfitters", revision: expect.stringMatching(/^[a-f0-9]{64}$/), vertical: "retail",
      capabilities: ["catalog"], styles: ["outdoor"],
      required_fields: ["business_name", "locality", "services"],
    });
    expect(update?.id).toBe(entry?.id);
    expect(update?.revision).not.toBe(entry?.revision);
  });

  it("blocks publication of a marked shell with missing data bindings or active HTML", () => {
    const missing = shell.replace("vigil:services", "vigil:description");
    expect(() => parseExpressDraft({ ...draft, html: missing }, undefined, true)).toThrow(/binding/);
    expect(() => parseExpressDraft({
      ...draft, html: shell.replace("</body>", "<form></form></body>"),
    }, undefined, true)).toThrow(/forms/);
    expect(() => parseExpressDraft({ ...draft, html: missing }, undefined, false)).not.toThrow();
  });
});
