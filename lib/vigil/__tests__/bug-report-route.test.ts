import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/dashboard/bug-report/route";
import { RateLimitedError } from "../auth/errors";
import type { EmailMessage } from "../email";

const mocks = vi.hoisted(() => ({
  viewer: vi.fn(),
  organization: vi.fn(),
  rateLimit: vi.fn(),
  email: vi.fn<(message: EmailMessage, id: string, key?: string) => Promise<{ sent: boolean; id?: string }>>(),
}));
vi.mock("@/lib/vigil/auth/session", () => ({ getViewer: mocks.viewer, getOrgContext: mocks.organization }));
vi.mock("@/lib/vigil/email", async (original) => ({
  ...await original<typeof import("../email")>(),
  sendEmail: mocks.email,
}));
vi.mock("@/lib/vigil/rate-limit", async (original) => ({
  ...await original<typeof import("../rate-limit")>(),
  enforceRateLimit: mocks.rateLimit,
  clientIp: async () => "192.0.2.4",
}));

const viewer = "c2f87375-3a58-4be9-a760-a5465949f203";
const report = "aade22f2-0326-44ea-9cd5-5b557aeb1fe1";
const origin = "https://vigil.example.test";

function request(options: { files?: File[]; origin?: string; message?: string } = {}) {
  const form = new FormData();
  form.set("reportId", report);
  form.set("message", options.message ?? "The <Save> button stopped responding.");
  form.set("to", "untrusted@example.test");
  for (const file of options.files ?? []) form.append("screenshots", file);
  return new Request(`${origin}/api/dashboard/bug-report`, {
    method: "POST", body: form, headers: { host: "vigil.example.test", origin: options.origin ?? origin },
  });
}

describe("Dashboard bug reports", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("VIGIL_BUG_REPORT_RESEND_API_KEY", "fixture-key");
    vi.stubEnv("STAFF_NOTIFY_EMAIL", "staff@example.test");
    mocks.viewer.mockResolvedValue({ user: { id: viewer, email: "user@example.test" } });
    mocks.organization.mockResolvedValue(null);
    mocks.rateLimit.mockResolvedValue(undefined);
    mocks.email.mockResolvedValue({ sent: true, id: "email-fixture" });
  });

  afterEach(() => vi.unstubAllEnvs());

  it("emails a workspace-free user's bug report and normalized attachments to staff", async () => {
    const png = await sharp({ create: { width: 80, height: 60, channels: 3, background: "white" } })
      .withMetadata().png().toBuffer();
    const upload = new File([new Uint8Array(png)], "customer-filename.png", { type: "image/png" });
    const response = await POST(request({ files: [upload] }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });

    const [email, key, credential] = mocks.email.mock.calls[0];
    expect(email).toMatchObject({ to: "staff@example.test", text: expect.stringContaining("From: user@example.test\nWorkspace: No workspace") });
    expect(email.html).toContain("&lt;Save&gt;");
    expect(key).toBe(`bug-report/${viewer}/${report}`);
    expect(credential).toBe("fixture-key");
    expect(email.attachments).toHaveLength(1);
    const attachment = email.attachments![0];
    expect(attachment).toMatchObject({ filename: "screenshot-1.webp", contentType: "image/webp" });
    expect(await sharp(attachment.content).metadata()).toMatchObject({ format: "webp", width: 80, height: 60 });
    expect((await sharp(attachment.content).metadata()).exif).toBeUndefined();
  });

  it("requires a signed-in, same-origin reporter and an available rate limit", async () => {
    expect((await POST(request({ origin: "https://other.example.test" }))).status).toBe(403);
    expect(mocks.viewer).not.toHaveBeenCalled();
    mocks.viewer.mockResolvedValueOnce(null);
    expect((await POST(request())).status).toBe(401);
    mocks.rateLimit.mockRejectedValueOnce(new RateLimitedError());
    expect((await POST(request())).status).toBe(429);
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it("rejects a blank report, an oversized upload, and an attachment whose bytes do not match its type", async () => {
    const spoofed = new File(["<svg/>"], "fake.png", { type: "image/png" });
    const large = new File([new Uint8Array(4 * 1024 * 1024)], "too-big.png", { type: "image/png" });
    for (const candidate of [request({ message: "   " }), request({ files: [spoofed] }), request({ files: [large] })]) {
      expect((await POST(candidate)).status).toBe(422);
    }
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it("leaves the retry idempotent if delivery acknowledgement is lost", async () => {
    mocks.email.mockResolvedValueOnce({ sent: false });
    expect((await POST(request())).status).toBe(502);
    expect((await POST(request())).status).toBe(200);
    expect(mocks.email.mock.calls.map(([, key]) => key)).toEqual(Array(2).fill(`bug-report/${viewer}/${report}`));
  });
});
