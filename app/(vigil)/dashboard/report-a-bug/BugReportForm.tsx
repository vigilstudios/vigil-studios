"use client";

import { useRef, useState, type FormEvent } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { FormError, FormSuccess, inputClass, labelClass } from "@/components/vigil/ui";
import { BUG_REPORT_MESSAGE_LIMIT, BUG_REPORT_SCREENSHOT_HINT, BUG_REPORT_SCREENSHOT_TYPES, checkBugReportScreenshots } from "@/lib/vigil/bug-report";

const sendError = "We couldn’t send your report. Your message and screenshots are still here. Please try again.";

export function BugReportForm() {
  const [files, setFiles] = useState<File[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const reportId = useRef<string | null>(null);

  function edit() {
    reportId.current = null;
    setProblem(null);
    setSent(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    reportId.current ??= crypto.randomUUID();
    data.set("reportId", reportId.current);
    for (const file of files) data.append("screenshots", file);
    setPending(true);
    setProblem(null);
    setSent(false);

    try {
      const response = await fetch("/api/dashboard/bug-report", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        setProblem(response.status < 500 && typeof result.error === "string" ? result.error : sendError);
        return;
      }
      form.reset();
      reportId.current = null;
      setFiles([]);
      setSent(true);
    } catch {
      setProblem(sendError);
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" action="/api/dashboard/bug-report" encType="multipart/form-data" onSubmit={submit}
      className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] p-4 sm:p-6">
      <label className={labelClass} htmlFor="bug-report-message">What went wrong?</label>
      <textarea id="bug-report-message" name="message" className={`${inputClass} min-h-32 resize-y`} rows={5}
        required maxLength={BUG_REPORT_MESSAGE_LIMIT} readOnly={pending} onChange={edit}
        placeholder="Tell us what you were doing and what happened." />

      <div className="mt-5">
        <label className="btn-secondary inline-flex min-h-10 gap-2 !px-3 !py-2 text-sm focus-within:ring-2 focus-within:ring-[color:var(--accent)]">
          <ImagePlus size={16} aria-hidden="true" /> Add screenshots
          <input type="file" className="sr-only" multiple accept={BUG_REPORT_SCREENSHOT_TYPES.join(",")}
            disabled={pending} aria-describedby="bug-report-screenshot-hint" onChange={(event) => {
              const next = [...files, ...Array.from(event.currentTarget.files ?? [])];
              event.currentTarget.value = "";
              const issue = checkBugReportScreenshots(next);
              if (issue) return setProblem(issue);
              edit();
              setFiles(next);
            }} />
        </label>
        <p id="bug-report-screenshot-hint" className="mt-2 text-xs text-[color:var(--text-secondary)]">{BUG_REPORT_SCREENSHOT_HINT}</p>
        {files.length > 0 && (
          <ul className="mt-3 grid gap-1.5" aria-label="Attached screenshots">
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-[color:var(--border)] px-3 py-1.5">
                <span className="truncate">{file.name}</span>
                <button type="button" className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-md hover:bg-[color:var(--bg-surface-soft)]"
                  aria-label={`Remove ${file.name}`} disabled={pending} onClick={() => {
                    edit();
                    setFiles(files.filter((_, i) => i !== index));
                  }}><X size={16} aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary min-h-10 gap-2 !px-4 !py-2 text-sm" disabled={pending}>
          <Send size={15} aria-hidden="true" /> {pending ? "Sending…" : "Send report"}
        </button>
        <FormError message={problem} />
        <FormSuccess message={sent ? "Your report was sent. Thank you." : null} />
      </div>
    </form>
  );
}
