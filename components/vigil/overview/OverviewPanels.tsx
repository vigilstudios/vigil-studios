"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  ChevronRight,
  Clock3,
  CreditCard,
  Sparkles,
  Globe2,
  Inbox,
  LockKeyhole,
  MousePointer2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { DashboardSiteFrame } from "@/components/vigil/DashboardSiteFrame";
import { DownloadSiteButton } from "@/components/vigil/DownloadSiteButton";
import { formatDate, formatRelative } from "@/lib/vigil/format";
import { measurementReportHref } from "@/lib/vigil/measurements/navigation";
import { measurementStateLabels } from "@/lib/vigil/measurements/contract";
import { contactInitials, sourceLabel } from "@/lib/vigil/leads/presentation";
import {
  STAGE_COLORS,
  STAGE_LABELS,
  leadStatusGroups,
  comparison,
  type ChartView,
  type OverviewData,
  type ReportRange,
} from "@/lib/vigil/overview/model";
import {
  ChartSwitcher,
  RankedBars,
  RingChart,
  TrendChart,
} from "./OverviewCharts";

export function WebsitePanel({ data }: { data: OverviewData }) {
  let host = data.domain?.hostname || data.site.name;
  try {
    host = new URL(data.site.live_url || "").hostname;
  } catch {
    /* Use the recorded domain/name. */
  }
  return (
    <div className="ov-website">
      <div className="ov-website-workspace">
        <div className="ov-preview">
          <DashboardSiteFrame
            key={`${data.site.id}:${data.site.last_deployed_at}`}
            src={data.site.live_url!}
            title={`${data.site.name} live preview`}
            address={host}
          />
        </div>
        <aside className="ov-website-meta" aria-label="Website details">
          <div className="ov-website-identity">
            <span className="ov-live">
              <i />
              Live website
            </span>
            <a
              className="ov-website-url"
              href={data.site.live_url!}
              target="_blank"
              rel="noreferrer"
            >
              {host
                .replace(/^www\./, "")
                .split(".")
                .map((part, index) => (
                  <span key={index}>
                    {index > 0 && (
                      <>
                        <wbr />.
                      </>
                    )}
                    {part}
                  </span>
                ))}
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>
          <SiteChecks data={data} />
          <div className="ov-website-published">
            Published{" "}
            {data.site.last_deployed_at
              ? formatRelative(data.site.last_deployed_at)
              : "· date not recorded"}
          </div>
          <Link className="ov-text-link" href="/dashboard/content">
            Manage content
            <ArrowUpRight size={13} />
          </Link>
        </aside>
      </div>
      <div className="ov-website-plan">
        <div className="ov-plan-label">
          <CreditCard size={14} /> Your Vigil plan
        </div>
        <ServicePanel data={data} />
      </div>
    </div>
  );
}

function SiteChecks({ data }: { data: OverviewData }) {
  const availability = data.measurements?.connections.find(
    (c) => c.kind === "site_security" && c.enabled,
  );
  const observed =
    availability?.payload?.kind === "site_security"
      ? availability.payload
      : null;
  const current =
    availability?.state === "current" &&
    availability.expiresAt &&
    Date.parse(availability.expiresAt) >= Date.parse(data.asOf);
  const checks = [
    {
      name: "Availability",
      icon: Globe2,
      value: availability
        ? current && observed
          ? observed.statusCode >= 200 &&
            observed.statusCode < 300 &&
            observed.checks.some(
              (c) => c.id === "https" && c.status === "passed",
            )
          : null
        : data.site.last_health_at
          ? data.site.health_ok
          : null,
      at: availability?.observedAt ?? data.site.last_health_at,
      unknown:
        availability?.state === "attention"
          ? "Check failed"
          : availability?.state === "stale"
            ? "Needs refresh"
            : availability
              ? "Checking"
              : "Not checked",
      detail: "Latest recorded HTTPS availability check",
    },
    {
      name: "HTTPS / SSL",
      icon: LockKeyhole,
      value: data.domain?.ssl_ok ?? null,
      at: data.domain?.last_checked_at,
    },
    {
      name: "Domain / DNS",
      icon: ShieldCheck,
      value: data.domain?.dns_ok ?? null,
      at: data.domain?.last_checked_at,
    },
  ];
  return (
    <div className="ov-site-checks">
      <ul className="ov-checks">
        {checks.map((check) => (
          <li key={check.name}>
            <check.icon size={16} aria-hidden="true" />
            <div
              title={
                check.at
                  ? `${check.detail ?? check.name} · checked ${formatRelative(check.at)}`
                  : "Check date not recorded"
              }
            >
              <strong>{check.name}</strong>
            </div>
            <span
              className="ov-check-state"
              data-state={
                check.value === null ? "unknown" : check.value ? "good" : "bad"
              }
            >
              {check.value === null ? (
                (check.unknown ?? "Pending")
              ) : check.value ? (
                <>
                  <Check size={11} />
                  Passed
                </>
              ) : (
                "Attention"
              )}
            </span>
          </li>
        ))}
      </ul>
      <Link className="ov-text-link" href="/dashboard/domain">
        Connection details
        <ChevronRight size={14} />
      </Link>
    </div>
  );
}

export function LeadTrendsPanel({
  data,
  range,
  view,
  onView,
}: {
  data: OverviewData;
  range: ReportRange;
  view: ChartView;
  onView: (v: ChartView) => void;
}) {
  const report = data.reports[range];
  return (
    <div className="ov-report-frame">
      <div className="ov-report-toolbar">
        <span className="ov-report-label">Received inquiries</span>
        <ChartSwitcher value={view} onChange={onView} label="Inquiry trends" />
      </div>
      <div className="ov-report-metrics ov-main-number">
        <strong>{report.total.toLocaleString()}</strong>
        <span>{report.total === 1 ? "inquiry" : "inquiries"}</span>
        <small className={report.total >= report.previous ? "ov-positive" : ""}>
          {data.completeHistory
            ? comparison(report.total, report.previous)
            : "Latest 10,000 records"}
        </small>
      </div>
      <div className="ov-report-plot">
        <TrendChart points={report.series} view={view} label="Inquiries" />
      </div>
      <div className="ov-report-footer">
        <span title="UTC · excludes spam">
          {!data.captureEnabled
            ? "Capture paused"
            : `${range === 90 ? "Weekly" : "Daily"} inquiries · UTC`}
        </span>
        <Link className="ov-text-link" href="/dashboard/leads">
          Lead Hub
          <ArrowUpRight size={12} />
        </Link>
      </div>
    </div>
  );
}

export function PipelinePanel({
  data,
  range,
  view,
  onView,
}: {
  data: OverviewData;
  range: ReportRange;
  view: "donut" | "bars";
  onView: (v: "donut" | "bars") => void;
}) {
  const report = data.reports[range];
  const groups = leadStatusGroups(report);
  return (
    <div className="ov-pipeline">
      <div
        className="ov-segments ov-status-switch"
        role="group"
        aria-label="Lead status view"
      >
        <button
          type="button"
          aria-pressed={view === "donut"}
          onClick={() => onView("donut")}
        >
          Donut
        </button>
        <button
          type="button"
          aria-pressed={view === "bars"}
          onClick={() => onView("bars")}
        >
          Bars
        </button>
      </div>
      {view === "donut" ? (
        <>
          <RingChart
            parts={groups}
            center={report.total.toLocaleString()}
            caption={report.total === 1 ? "inquiry" : "inquiries"}
            label={`Current statuses of ${report.total} ${report.total === 1 ? "inquiry" : "inquiries"} received in the selected period`}
          />
          <ul className="ov-legend">
            {groups.map((stage) => (
              <li key={stage.label}>
                <i style={{ background: stage.color }} />
                <span title={stage.label}>{stage.label}</span>
                <strong>{stage.value}</strong>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <RankedBars
          items={groups}
          label="Current lead statuses"
          total={report.total}
        />
      )}
      <Link
        className="ov-pipeline-link"
        href="/dashboard/leads"
        title={`Current status of inquiries received in the last ${range} days. In progress includes contacted, qualified and booked.`}
      >
        View Lead Hub
        <ChevronRight size={12} />
      </Link>
    </div>
  );
}

export function TrafficPanel({
  data,
  range,
  view,
  onView,
}: {
  data: OverviewData;
  range: ReportRange;
  view: ChartView;
  onView: (v: ChartView) => void;
}) {
  const [tab, setTab] = useState<"trend" | "sources" | "pages">("trend");
  const report = data.traffic?.[range];
  const connection = data.measurements?.connections.find(
    (c) => c.kind === "traffic",
  );
  return (
    <div className="ov-report-frame">
      <div className="ov-report-toolbar">
        <div
          className="ov-underline-tabs"
          role="group"
          aria-label="Traffic report"
        >
          {(["trend", "sources", "pages"] as const).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
            >
              {key === "trend"
                ? "Audience"
                : key === "sources"
                  ? "Sources"
                  : "Pages"}
            </button>
          ))}
        </div>
        <div style={{ visibility: tab === "trend" ? "visible" : "hidden" }}>
          <ChartSwitcher
            value={view}
            onChange={onView}
            label="Website traffic"
          />
        </div>
      </div>
      <div className="ov-report-metrics ov-traffic-metrics">
        <div>
          <span>Visitors</span>
          <strong>{report?.visitors.toLocaleString() ?? "—"}</strong>
        </div>
        <div>
          <span>Page views</span>
          <strong>{report?.pageViews.toLocaleString() ?? "—"}</strong>
        </div>
      </div>
      <div className="ov-report-plot">
        {report ? (
          tab === "trend" ? (
            report.series.length ? (
              <TrendChart
                points={report.series}
                view={view}
                label="Visitors"
                color="var(--workspace-traffic-color, var(--ov-royal))"
              />
            ) : (
              <p className="ov-footnote">No daily observations yet.</p>
            )
          ) : (
            <RankedBars
              items={tab === "sources" ? report.sources : report.pages}
              label={
                tab === "sources"
                  ? "Visitor sources"
                  : "Top pages by page views"
              }
              color="var(--workspace-traffic-color, var(--ov-royal))"
            />
          )
        ) : (
          <div className="ov-unconnected">
            <MousePointer2 size={22} />
            <h3>Know who’s finding you.</h3>
            <p>
              Traffic appears once analytics is connected. No visitor data is
              available yet.
            </p>
            <span className="ov-neutral-pill">
              {connection?.enabled
                ? measurementStateLabels[connection.state]
                : "Analytics not connected"}
            </span>
          </div>
        )}
      </div>
      <div className="ov-report-footer">
        <span
          title={
            connection?.observedAt
              ? `Vercel Web Analytics · checked ${formatRelative(connection.observedAt)} · visitor identities reset daily; unreported days remain unknown.`
              : "Vercel Web Analytics"
          }
        >
          {data.measurements?.updatesEnabled === false
            ? "Updates paused"
            : connection
              ? measurementStateLabels[connection.state]
              : "Not connected"}
          {connection?.observedAt
            ? ` · ${formatRelative(connection.observedAt)}`
            : ""}
        </span>
        <Link
          className="ov-text-link"
          href={measurementReportHref(data.site.id, range, "traffic")}
          aria-label="View traffic report"
        >
          View report
          <ArrowUpRight size={12} />
        </Link>
      </div>
    </div>
  );
}

export function InsightsPanel() {
  return (
    <div className="ov-insights">
      <span className="ov-neutral-pill">Coming soon</span>
      <Sparkles size={26} aria-hidden="true" />
      <p>Performance highlights, emerging trends and suggested next steps.</p>
      <small>Insights and automated recommendations are not active yet.</small>
    </div>
  );
}

export function InboxPanel({
  data,
  compact = false,
}: {
  data: OverviewData;
  compact?: boolean;
}) {
  const [view, setView] = useState<"followup" | "recent">("followup");
  const rows = (view === "followup" ? data.queue : data.recent).slice(
    0,
    compact ? 3 : 5,
  );
  const contact = (lead: (typeof rows)[number]) => {
    const details =
      lead.contact &&
      typeof lead.contact === "object" &&
      !Array.isArray(lead.contact)
        ? lead.contact
        : {};
    return {
      name: typeof details.name === "string" ? details.name : "Website visitor",
      email: typeof details.email === "string" ? details.email : "",
    };
  };
  return (
    <>
      <div className="ov-inbox-top">
        <div className="ov-underline-tabs">
          <button
            type="button"
            aria-pressed={view === "followup"}
            onClick={() => setView("followup")}
          >
            {compact ? "First reply" : "Needs a first reply"}{" "}
            <span>{data.awaiting}</span>
          </button>
          <button
            type="button"
            aria-pressed={view === "recent"}
            onClick={() => setView("recent")}
          >
            {compact ? "Recent" : "Recent inquiries"}
          </button>
        </div>
        {!compact && (
          <span className="ov-inbox-unread">{data.unread} unread</span>
        )}
      </div>
      {rows.length ? (
        compact ? (
          <ul className="ov-inbox-compact">
            {rows.map((lead) => {
              const { name } = contact(lead);
              return (
                <li key={lead.id}>
                  <Link href={`/dashboard/leads/${lead.id}`}>
                    <span className="ov-avatar">{contactInitials(name)}</span>
                    <span>
                      <strong>{name}</strong>
                      <small>
                        {sourceLabel(lead.source)} ·{" "}
                        {formatRelative(lead.received_at)}
                      </small>
                    </span>
                    <ArrowUpRight size={13} />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="ov-inbox-table">
            <table>
              <caption className="ov-sr-only">
                {view === "followup"
                  ? "Oldest new inquiries awaiting a first reply"
                  : "Latest website inquiries"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Contact</th>
                  <th scope="col" className="ov-source-cell">
                    Source
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col">Received</th>
                  <th scope="col">
                    <span className="ov-sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((lead) => {
                  const { name, email } = contact(lead);
                  return (
                    <tr key={lead.id}>
                      <td>
                        <div className="ov-contact">
                          <span className="ov-avatar">
                            {contactInitials(name)}
                          </span>
                          <div>
                            <Link href={`/dashboard/leads/${lead.id}`}>
                              {!lead.read_at && <i className="ov-unread-dot" />}
                              {name}
                            </Link>
                            {email && <small>{email}</small>}
                          </div>
                        </div>
                      </td>
                      <td className="ov-source-cell">
                        {sourceLabel(lead.source)}
                      </td>
                      <td>
                        <span
                          className="ov-stage-pill"
                          style={
                            {
                              "--stage-color":
                                lead.status === "spam"
                                  ? "var(--ov-muted)"
                                  : STAGE_COLORS[lead.status],
                            } as React.CSSProperties
                          }
                        >
                          {lead.status === "spam"
                            ? "Spam"
                            : STAGE_LABELS[lead.status]}
                        </span>
                      </td>
                      <td>
                        <time dateTime={lead.received_at}>
                          {formatRelative(lead.received_at)}
                        </time>
                      </td>
                      <td>
                        <Link
                          className="ov-icon-button"
                          href={`/dashboard/leads/${lead.id}`}
                          aria-label={`Open inquiry from ${name}`}
                        >
                          <ArrowUpRight size={15} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="ov-quiet-empty">
          <Inbox size={25} />
          <h3>
            {view === "followup"
              ? "You’re all caught up."
              : "Your next conversation starts here."}
          </h3>
          <p>
            {view === "followup"
              ? "No inquiries are marked New. New inquiries appear here until you update their status."
              : "Your latest website inquiries will appear here."}
          </p>
        </div>
      )}
      <div className="ov-panel-bottom">
        <span>
          {view === "followup"
            ? "Oldest first · New status"
            : "Latest inquiries · all time"}
        </span>
        <Link
          href={
            view === "followup"
              ? "/dashboard/leads?status=new"
              : "/dashboard/leads"
          }
        >
          Open inbox
          <ArrowRight size={13} />
        </Link>
      </div>
    </>
  );
}

export function ActivityPanel({
  data,
  compact = false,
}: {
  data: OverviewData;
  compact?: boolean;
}) {
  const [view, setView] = useState<"activity" | "releases">("activity");
  const releases = data.releases.filter(
    (row) => row.environment === "production",
  );
  return (
    <>
      <div
        className="ov-segments ov-activity-switch"
        role="group"
        aria-label="Recent work view"
      >
        <button
          type="button"
          aria-pressed={view === "activity"}
          onClick={() => setView("activity")}
        >
          Activity
        </button>
        <button
          type="button"
          aria-pressed={view === "releases"}
          onClick={() => setView("releases")}
        >
          Releases
        </button>
      </div>
      {view === "activity" ? (
        data.activity.length ? (
          <ol className={`ov-timeline ${compact ? "" : "ov-timeline-wide"}`}>
            {data.activity.slice(0, compact ? 3 : 8).map((event) => (
              <li key={event.id}>
                <i data-tone={event.tone} />
                <div>
                  <strong>{event.title}</strong>
                  <time dateTime={event.at}>
                    {compact
                      ? formatRelative(event.at)
                      : `${formatDate(event.at)} · ${formatRelative(event.at)}`}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="ov-quiet-empty">
            <Activity size={23} />
            <p>Updates from Vigil will appear here.</p>
          </div>
        )
      ) : releases.length ? (
        <ol className={`ov-release-list ${compact ? "" : "ov-releases-wide"}`}>
          {releases.slice(0, compact ? 3 : 8).map((row) => {
            const duration = row.finished_at
              ? Math.max(
                  0,
                  (Date.parse(row.finished_at) - Date.parse(row.created_at)) /
                    1000,
                )
              : null;
            return (
              <li key={row.id}>
                <span className="ov-release-icon" data-state={row.status}>
                  <Box size={15} />
                </span>
                <div>
                  <strong>
                    {row.status === "ready"
                      ? "Website published"
                      : row.status === "error"
                        ? "Release failed"
                        : row.status === "canceled"
                          ? "Release canceled"
                          : "Release in progress"}
                  </strong>
                  <time dateTime={row.created_at}>
                    {formatRelative(row.created_at)}
                  </time>
                </div>
                <small>
                  {duration === null
                    ? "—"
                    : duration < 60
                      ? `${Math.round(duration)}s`
                      : `${Math.round(duration / 60)}m`}
                </small>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="ov-quiet-empty">
          <Box size={23} />
          <p>No production releases recorded.</p>
        </div>
      )}
      <p className="ov-footnote">
        {view === "activity"
          ? "Recent activity across your business."
          : "Recent production releases · duration from recorded timestamps."}
      </p>
    </>
  );
}

export function ServicePanel({ data }: { data: OverviewData }) {
  const plan = data.subscription;
  return (
    <div className="ov-service">
      <div className="ov-service-copy">
        <span className="ov-service-icon">
          <ShieldCheck size={23} />
        </span>
        <div>
          <h3>{plan?.name ?? "Your Vigil service"}</h3>
          <p>
            {plan ? (
              <>
                {plan.status.replace(/_/g, " ")}
                {plan.renewsAt
                  ? ` · ${plan.cancels ? "Ends" : "Renews"} ${formatDate(plan.renewsAt)}`
                  : ""}
              </>
            ) : (
              "Subscription details are not available."
            )}
          </p>
        </div>
      </div>
      <div className="ov-service-requests">
        <Clock3 size={16} />
        <span>
          <strong>{data.openRequests}</strong> open change{" "}
          {data.openRequests === 1 ? "request" : "requests"}
        </span>
      </div>
      <div className="ov-service-actions">
        <Link href="/dashboard/requests" className="ov-button">
          {data.canRequest ? "Request a change" : "View change options"}
          <ArrowUpRight size={14} />
        </Link>
        <Link href="/dashboard/billing" className="ov-text-link">
          Manage plan
          <ChevronRight size={13} />
        </Link>
        {data.canExport &&
          data.site.export_eligible &&
          data.site.code_ownership === "customer_owned" && (
            <DownloadSiteButton websiteId={data.site.id} />
          )}
      </div>
    </div>
  );
}

export function SnapshotStrip({
  data,
  range,
}: {
  data: OverviewData;
  range: ReportRange;
}) {
  const report = data.reports[range];
  return (
    <div className="ov-snapshot">
      <div>
        <span className="ov-snapshot-icon">
          <Users size={17} />
        </span>
        <div>
          <span>New inquiries</span>
          <strong>{report.total.toLocaleString()}</strong>
        </div>
        <small>Last {range} days</small>
      </div>
      <div>
        <span className="ov-snapshot-icon ov-cyan">
          <Inbox size={17} />
        </span>
        <div>
          <span>Awaiting first reply</span>
          <strong>{data.awaiting.toLocaleString()}</strong>
        </div>
        <Link href="/dashboard/leads?status=new">
          View queue
          <ArrowUpRight size={12} />
        </Link>
      </div>
      <div>
        <span className="ov-snapshot-icon ov-purple">
          <Check size={17} />
        </span>
        <div>
          <span>Marked won</span>
          <strong>{report.won.toLocaleString()}</strong>
        </div>
        <small>From this period’s inquiries</small>
      </div>
    </div>
  );
}
