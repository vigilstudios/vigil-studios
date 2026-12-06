import { z } from "zod";
import { ForbiddenError, ProviderError, UnauthenticatedError, ValidationError, isVigilError, toActionError } from "@/lib/vigil/auth/errors";
import { isSameOriginRequest } from "@/lib/vigil/auth/origin";
import { getOrgContext, getViewer } from "@/lib/vigil/auth/session";
import { boundedMultipartForm, normalizeBlogImage } from "@/lib/vigil/blog/image-upload";
import { BUG_REPORT_MESSAGE_LIMIT, BUG_REPORT_SCREENSHOT_BYTES, checkBugReportScreenshots } from "@/lib/vigil/bug-report";
import { escapeHtml, layout, sendEmail, staffNotificationAddress } from "@/lib/vigil/email";
import { clientIp, enforceRateLimit, limitKey, RATE_LIMITS } from "@/lib/vigil/rate-limit";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    if (!request.headers.has("origin") || !isSameOriginRequest(request)) throw new ForbiddenError();
    const viewer = await getViewer();
    if (!viewer) throw new UnauthenticatedError();
    const key = process.env.VIGIL_BUG_REPORT_RESEND_API_KEY;
    if (!key) throw new ProviderError("resend", "Bug report email is unavailable.");

    const ip = await clientIp();
    await Promise.all([
      enforceRateLimit(limitKey("bug-report:user", viewer.user.id), RATE_LIMITS.bugReportUser, true),
      enforceRateLimit(limitKey("bug-report:ip", ip), RATE_LIMITS.bugReportIp, true),
    ]);

    const form = await boundedMultipartForm(request, BUG_REPORT_SCREENSHOT_BYTES + 64 * 1024, {
      type: "The report could not be read. Please try again.",
      missing: "Describe what went wrong.",
      size: "Screenshots must be 3 MB or smaller in total.",
    });
    const reportId = z.uuid().safeParse(form.get("reportId"));
    if (!reportId.success) throw new ValidationError("The report could not be read. Please try again.");
    const message = z.string().trim().min(1).max(BUG_REPORT_MESSAGE_LIMIT).safeParse(form.get("message"));
    if (!message.success) throw new ValidationError(`Describe what went wrong in up to ${BUG_REPORT_MESSAGE_LIMIT.toLocaleString("en-US")} characters.`);

    const files = form.getAll("screenshots");
    if (!files.every((file) => file instanceof File)) throw new ValidationError("Choose a JPG, PNG or WebP screenshot.");
    const issue = checkBugReportScreenshots(files);
    if (issue) throw new ValidationError(issue);

    const attachments = [];
    for (const file of files) {
      const image = await normalizeBlogImage(file);
      attachments.push({ filename: `screenshot-${attachments.length + 1}.webp`, contentType: "image/webp", content: image.data });
    }

    const workspace = (await getOrgContext())?.organization.name ?? "No workspace";
    const sender = viewer.user.email ?? viewer.profile.email;
    const title = "Dashboard bug report";
    const details = `From: ${sender}\nWorkspace: ${workspace}\nReport: ${reportId.data}`;
    const result = await sendEmail({
      to: staffNotificationAddress(),
      subject: title,
      text: `${details}\n\n${message.data}`,
      html: layout(title, `<p style="white-space:pre-wrap">${escapeHtml(details)}</p><p style="white-space:pre-wrap">${escapeHtml(message.data)}</p>`),
      attachments,
    }, `bug-report/${viewer.user.id}/${reportId.data}`, key);
    if (!result.sent || !result.id) throw new ProviderError("resend", "Bug report email was not accepted.");

    return Response.json({ ok: true }, { headers });
  } catch (error) {
    return Response.json(toActionError(error), { status: isVigilError(error) ? error.status : 500, headers });
  }
}
