export const BUG_REPORT_MESSAGE_LIMIT = 4000;
export const BUG_REPORT_SCREENSHOT_LIMIT = 3;
export const BUG_REPORT_SCREENSHOT_BYTES = 3 * 1024 * 1024;
export const BUG_REPORT_SCREENSHOT_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const BUG_REPORT_SCREENSHOT_HINT = "Attach up to 3 JPG, PNG or WebP screenshots, up to 3 MB total.";

export function checkBugReportScreenshots(files: File[]): string | null {
  if (files.length > BUG_REPORT_SCREENSHOT_LIMIT) return BUG_REPORT_SCREENSHOT_HINT;
  if (files.some((file) => !BUG_REPORT_SCREENSHOT_TYPES.includes(file.type) || file.size === 0)) {
    return "Choose a JPG, PNG or WebP screenshot.";
  }
  if (files.reduce((total, file) => total + file.size, 0) > BUG_REPORT_SCREENSHOT_BYTES) {
    return "Screenshots must be 3 MB or smaller in total.";
  }
  return null;
}
