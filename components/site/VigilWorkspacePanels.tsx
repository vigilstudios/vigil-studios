"use client";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, BarChart3, Bell, Box, BrickWall, Bug, CalendarDays, Check, ChevronDown, ChevronLeft,
  ChevronRight, ClipboardList, Clock3, CreditCard, Download, FileText, Gauge, Globe2, GripVertical, Inbox, LayoutGrid,
  LockKeyhole, Mail, Monitor, Package, PenLine, PieChart, Plus, ScanLine, Search, Settings2, ShieldCheck,
  ShieldQuestion, ShoppingBag, Smartphone, Sparkles, Store, Table2,
} from "lucide-react";
import { RingChart, TrendChart } from "@/components/vigil/overview/OverviewCharts";
import styles from "./vigil-workspace-preview.module.css";
import { discoveryBooking, domainConnection, leadArrivals, productStory, type StoryMotion } from "./dashboard-story";

type Tone = "good" | "blue" | "violet" | "amber" | "neutral";

function Status({ tone = "good", children }: { tone?: Tone; children: string }) {
  return <span data-tone={tone} className={styles.status}><i aria-hidden="true" />{children}</span>;
}

function Card({ title, icon: Icon, meta, className = "", tone, children }: {
  title: string; icon?: typeof Package; meta?: ReactNode; className?: string;
  tone?: "website" | "security" | "insights"; children: ReactNode;
}) {
  return (
    <section className={`${styles.card} ${className}`} data-card-tone={tone}>
      <div className={styles.cardHeading}><h3>{Icon && <Icon size={15} aria-hidden="true" />}{title}</h3>{meta}</div>
      {children}
    </section>
  );
}

const sampleHeadline = "Objects with intent.";
const headlineWords = sampleHeadline.split(" ").map((word, index, words) => ({
  word,
  offset: words.slice(0, index).join("").length + index,
}));

function WebsiteHeadline({ playing }: { playing: boolean }) {
  return (
    <strong className={playing ? styles.buildHeadline : undefined}>
      {playing ? headlineWords.map(({ word, offset }, index) => (
        <Fragment key={word}>
          {index > 0 ? " " : null}
          <span className={styles.buildWord}>
            {Array.from(word, (letter, letterIndex) => (
              <span key={letterIndex} style={{ "--letter-delay": `${1120 + (offset + letterIndex) * 68}ms` } as CSSProperties}>{letter}</span>
            ))}
          </span>
        </Fragment>
      )) : sampleHeadline}
    </strong>
  );
}

function WebsiteFrame({ live = false, playing = false }: { live?: boolean; playing?: boolean }) {
  return (
    <div className={styles.websiteFrame} aria-label="Northline Studio sample website">
      <div className={styles.browserBar}>
        <span>{live ? domainConnection.name : "Northline Studio · Current build"}</span>
        <span className={styles.devices} aria-hidden="true"><Monitor size={12} /><Smartphone size={11} /></span>
      </div>
      <div className={styles.sampleSite} data-assemble={playing || undefined}>
        <div className={styles.samplePhoto} role="img" aria-label="A cobalt ceramic vase and a red bowl from Northline’s collection">
          {playing && <span className={styles.resizeFrame} aria-hidden="true"><i /><i /><i /><i /></span>}
        </div>
        <div className={styles.sampleNav}>
          <b><span className={styles.northlineMark} aria-hidden="true" />Northline</b>
          <span className={styles.sampleNavLinks}><span>Collection</span><span>Our studio</span></span>
          <span className={styles.sampleBag}><ShoppingBag size={12} aria-hidden="true" /> <span>Bag</span></span>
        </div>
        <div className={styles.sampleHero}>
          <div>
            <p className={styles.sampleEyebrow}>Small-batch ceramics</p>
            <WebsiteHeadline playing={playing} />
            <p className={styles.sampleDescription}>Hand-finished objects for everyday rituals.</p>
            <span className={styles.sampleCta}>Shop the collection <ArrowUpRight size={11} aria-hidden="true" /></span>
          </div>
        </div>
        <div className={styles.sampleFooter}><span>Studio Editions</span><span>Made in small batches</span></div>
        {playing && (
          <div className={styles.buildDraft} aria-hidden="true">
            <div className={styles.buildGuides}><span /><span /><span /><span /></div>
            <div className={styles.buildPlaceholder}><LayoutGrid size={18} /></div>
            <div className={styles.buildDraftBlock}><i /><i /><i /></div>
          </div>
        )}
      </div>
    </div>
  );
}

const checks = [
  { label: "Availability", icon: Globe2 },
  { label: "HTTPS / SSL", icon: LockKeyhole },
  { label: "Domain / DNS", icon: ShieldCheck },
] as const;

function SiteChecks() {
  return <ul className={styles.siteChecks}>{checks.map(({ label, icon: Icon }) => (
    <li key={label}><span><Icon size={13} aria-hidden="true" />{label}</span><strong><Check size={12} aria-hidden="true" /> Passed</strong></li>
  ))}</ul>;
}

function List({ entries }: { entries: readonly (readonly [string, string, Tone?])[] }) {
  return <ul className={styles.keyValues}>{entries.map(([label, value, tone]) => (
    <li key={label}><span>{label}</span>{tone ? <Status tone={tone}>{value}</Status> : <strong>{value}</strong>}</li>
  ))}</ul>;
}

function PseudoAction({ children }: { children: ReactNode }) {
  return <span className={styles.pseudoAction}>{children}</span>;
}

function TextAction({ children }: { children: ReactNode }) {
  return <span className={styles.textAction}>{children} <ChevronRight size={12} aria-hidden="true" /></span>;
}

function TabStrip({ items, selected }: { items: readonly string[]; selected: string }) {
  return <div className={styles.tabStrip}>{items.map((label) => <span key={label} data-current={label === selected}>{label}</span>)}</div>;
}

const securityChecks = [
  { title: "Dependency alerts", value: "Clear", icon: Bug },
  { title: "Exploits", value: "Pending", icon: ScanLine },
  { title: "Suspicious activity", value: "Pending", icon: Activity },
  { title: "Firewall", value: "Pending", icon: BrickWall },
];

function Security() {
  return (
    <Card title="Vigil Security" icon={ShieldCheck} tone="security" className={styles.security}>
      <div className={styles.securitySummary}><span><ShieldQuestion size={25} aria-hidden="true" /></span><div><strong>Limited coverage</strong><p>Connected checks provide limited coverage</p></div></div>
      <TabStrip items={["Overview", "Alerts · Pending"]} selected="Overview" />
      <ul className={styles.securityChecks}>{securityChecks.map(({ title, value, icon: Icon }) =>
        <li key={title}><Icon size={13} aria-hidden="true" /><span>{title}<small>{value}</small></span></li>)}</ul>
      <p className={styles.cardNote}><i />Latest check 6 h ago</p>
    </Card>
  );
}

const leadParts = [
  { label: "New", value: 3, color: "var(--green)" },
  { label: "In progress", value: 7, color: "#4161d4" },
  { label: "Won", value: 2, color: "#97ad68" },
  { label: "Lost", value: 0, color: "#72787f" },
];

const traffic = [9, 6, 12, 9, 17, 12, 10, 17, 12, 14, 10];
const inquiriesTrend = [0, 1, 1, 0, 2, 0, 2, 1, 1, 2, 2];

function Plot({ values, label, color }: { values: number[]; label: string; color?: string }) {
  const points = values.map((value, i) => ({ date: `2026-11-${i + 8}`, label: `Nov ${i + 8}`, value }));
  return <div className={styles.plot}><TrendChart points={points} view="area" label={label} color={color} fitHeight /></div>;
}

function ReportNumber({ value, playing }: { value: number; playing?: boolean }) {
  const number = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!playing || !number.current) return;
    const element = number.current;
    const start = performance.now();
    let frame = 0;
    function tick(now: number) {
      const t = Math.min(1, (now - start) / 1900);
      element.textContent = String(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, value]);
  return <strong ref={number} aria-label={String(value)}>{playing ? 0 : value}</strong>;
}

function Overview({ playing }: StoryMotion) {
  return (
    <div className={styles.overview} data-report-motion={playing || undefined}>
      <Card title="Your website" icon={Globe2} tone="website" className={styles.overviewSite}>
        <div className={styles.overviewSiteBody}>
          <WebsiteFrame live />
          <aside className={styles.siteMeta}>
            <span className={styles.liveStatus}><i />Live website</span>
            <strong className={styles.host}>{domainConnection.name} <ArrowUpRight size={12} aria-hidden="true" /></strong>
            <SiteChecks />
            <TextAction>Connection details</TextAction>
            <span className={styles.muted}>Published Nov 12, 2026</span>
            <TextAction>Manage content</TextAction>
          </aside>
        </div>
        <div className={styles.plan}>
          <div><span><CreditCard size={13} aria-hidden="true" /> Your Vigil plan</span><strong>Vigil Care</strong><small>Active</small></div>
          <span><Clock3 size={12} aria-hidden="true" /> 0 open change requests</span>
          <div className={styles.planActions}><PseudoAction>Request a change <ArrowUpRight size={12} aria-hidden="true" /></PseudoAction><PseudoAction><Download size={12} aria-hidden="true" /> Download site (.zip)</PseudoAction></div>
        </div>
      </Card>
      <div className={styles.overviewAside}>
        <Security />
        <div className={styles.overviewMini}>
          <Card title="Site quality" icon={Gauge} meta={<GripVertical size={13} aria-hidden="true" />}>
            <div className={styles.score}><div>SEO <strong>100<small>/100</small></strong></div><div className={styles.scoreTrack}><i /></div></div>
            <div className={styles.score}><div>Performance <strong>96<small>/100</small></strong></div><div className={styles.scoreTrack}><i style={{ width: "96%" }} /></div></div>
            <div className={styles.score}><div>Speed <strong>2.4<small> s</small></strong></div><small>LCP</small></div>
            <TextAction>View report</TextAction>
          </Card>
          <Card title="Lead status" icon={PieChart} meta={<GripVertical size={13} aria-hidden="true" />}>
            <div className={styles.leadRing}><RingChart parts={leadParts} center="12" caption="inquiries" label="12 sample inquiries by status" /></div>
            <ul className={styles.leadLegend}>{leadParts.map(({ label, value, color }) => <li key={label}><i style={{ background: color }} />{label}<strong>{value}</strong></li>)}</ul>
          </Card>
        </div>
      </div>
      <div className={styles.overviewReports}>
        <Card title="Insights" icon={Sparkles} tone="insights" className={styles.insights} meta={<GripVertical size={13} aria-hidden="true" />}>
          <Status tone="neutral">Coming soon</Status><p>Performance highlights, emerging trends and suggested next steps.</p>
        </Card>
        <Card title="Website traffic" icon={Activity} meta={<BarChart3 size={13} aria-hidden="true" />}>
          <div className={styles.reportSummary}><span>Visitors<ReportNumber value={128} playing={playing} /></span><span>Page views<ReportNumber value={173} playing={playing} /></span></div>
          <Plot values={traffic} label="Sample visits" color="var(--workspace-accent)" />
        </Card>
        <Card title="Inquiry trends" icon={BarChart3} meta={<GripVertical size={13} aria-hidden="true" />}>
          <div className={styles.reportSummary}><span>Received inquiries<ReportNumber value={12} playing={playing} /></span><span className={styles.gain}>+3 vs last period</span></div>
          <Plot values={inquiriesTrend} label="Sample inquiries" />
        </Card>
      </div>
    </div>
  );
}

function Website({ playing, reviewPhase = "ready" }: StoryMotion) {
  const ready = reviewPhase !== "building";
  const approved = reviewPhase === "approved" || reviewPhase === "locked";
  const reviewStatus = approved ? "Approved · Locked" : ready ? "Ready for review" : "Building the website";

  return (
    <div className={styles.moduleGrid} data-build-ready={ready}>
      <Card title="Northline Studio" icon={Monitor} meta={<Status tone={ready ? "good" : "violet"}>{reviewStatus}</Status>} tone="website" className={styles.buildSite}>
        <div className={styles.subHeading}><span>Current build</span><span>Professional website</span></div>
        <WebsiteFrame playing={playing} />
        <div className={styles.cardFoot}>
          <span>{approved ? "Approved design · Locked" : "Current build for review"}</span>
          <PseudoAction>Open full preview <ArrowUpRight size={12} aria-hidden="true" /></PseudoAction>
        </div>
      </Card>
      <div className={styles.moduleAside}>
        <Card title="Design review" icon={PenLine} className={styles.readyHighlight}>
          <div className={styles.blockCallout}>
            <span>{approved ? "Ready for launch" : "Your next step"}</span>
            <strong>{approved ? "Design locked in" : ready ? "Review your website" : "Build in progress"}</strong>
            <p>{approved ? "Ready to publish once the domain is connected." : ready ? "The full-site preview is ready for your feedback." : "The preview will appear here before launch."}</p>
          </div>
          <List entries={[
            ["Design direction", "Approved", "good"],
            ["Full-site review", approved ? "Approved" : ready ? "Ready for your review" : "Upcoming", ready ? "good" : "neutral"],
          ]} />
        </Card>
        <Card title="Website tools" icon={Settings2}>
          <List entries={[["Ongoing website updates", "Vigil Care"], ["Website code", "Yours"]]} />
          <TextAction>Request a change</TextAction>
        </Card>
      </div>
      <div className={styles.moduleLower}>
        <Card title="Build details" icon={Box}><List entries={[["Website build", "Professional"], ["Started", "Oct 26"], ["Target launch", "Nov 12"]]} /></Card>
        <Card title="Connection checks" icon={ShieldCheck}><List entries={[["Domain / DNS", "Pending", "amber"], ["HTTPS / SSL", "Pending", "amber"]]} /></Card>
        <Card title="Build history" icon={Clock3}><List entries={[["Preview build", ready ? "Ready" : "Building", ready ? "good" : "violet"], ["Design direction", "Approved", "good"]]} /></Card>
      </div>
    </div>
  );
}

const domainOptions = [domainConnection.name, "northlinestudio.com", "shopnorthline.com"];

function ConnectedDomainDetails() {
  return (
    <>
      <Card title="Website address" icon={Globe2}
        className={`${styles.mainCard} ${styles.domainStoryCard} ${styles.readyHighlight}`} meta={<Status>Connected</Status>}>
        <div className={styles.domainReadiness} data-connected="true">
          <div className={`${styles.domainAddress} ${styles.readyHighlight}`}>
            <span><Globe2 size={22} aria-hidden="true" /></span>
            <div><strong>{domainConnection.name}</strong><small>Website connected securely</small></div>
          </div>
          <ul className={styles.domainChecks}>
            <li><ScanLine size={15} aria-hidden="true" /><strong>Public DNS</strong><Status>Verified</Status></li>
            <li><LockKeyhole size={15} aria-hidden="true" /><strong>HTTPS certificate</strong><Status>Active</Status></li>
            <li><Monitor size={15} aria-hidden="true" /><strong>Website reachability</strong><Status>Reachable</Status></li>
          </ul>
        </div>
      </Card>
      <Card title="Registration & receipt" icon={FileText} className={styles.domainRegistration}>
        <List entries={[
          ["Registration", "Registered", "good"],
          ["Owner’s email", "Verified", "good"],
          ["Expires", "Nov 18, 2027"],
          ["Renewal", "Manual renewal"],
        ]} />
      </Card>
      <div className={styles.domainStoryDetails}>
        <Card title="DNS records" icon={ScanLine}>
          <List entries={[[ "A · @", "Verified", "good" ], [ "CNAME · www", "Verified", "good" ]]} />
        </Card>
        <Card title="Registration and connection status" icon={ShieldCheck}>
          <List entries={[[ "Secure connection", "Ready", "good" ], [ "Approved design", "Ready to publish", "good" ]]} />
        </Card>
      </div>
    </>
  );
}

function DomainConnection({ playing }: { playing: boolean }) {
  const [step, setStep] = useState(0);
  const phase = playing ? step : 6;
  const selected = phase >= 1;
  const checking = phase >= 2;
  const dnsReady = phase >= 3;
  const httpsReady = phase >= 4;
  const reachable = phase >= 5;
  const connected = phase === 6;

  useEffect(() => {
    if (!playing) return;
    const milestones = [domainConnection.selectedAt, domainConnection.checksStartAt, domainConnection.dnsReadyAt, domainConnection.httpsReadyAt, domainConnection.reachabilityReadyAt, domainConnection.connectedAt];
    const timers = milestones.map((at, index) => window.setTimeout(() => setStep(index + 1), at));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [playing]);

  if (connected) {
    return (
      <div className={`${styles.moduleGrid} ${styles.domainStory}`} data-domain-stage="connected">
        <ConnectedDomainDetails />
      </div>
    );
  }

  const readiness = [
    { title: "DNS records", detail: "Point the address to Northline Studio", icon: ScanLine, done: dnsReady, pending: checking },
    { title: "HTTPS certificate", detail: "Secure the website connection", icon: LockKeyhole, done: httpsReady, pending: dnsReady },
    { title: "Website reachability", detail: "Confirm the site answers securely", icon: Monitor, done: reachable, pending: httpsReady },
  ];
  const progress = reachable ? 100 : httpsReady ? 95 : dnsReady ? 67 : 33;

  return (
    <div className={`${styles.moduleGrid} ${styles.domainStory}`} data-domain-stage={checking ? "readiness" : "choose"}>
      <Card title="Website address" icon={Globe2} className={`${styles.mainCard} ${styles.domainStoryCard}`}
        meta={<Status tone="neutral">{checking ? "Checking readiness" : "Choose a domain"}</Status>}>
        {checking ? (
          <div className={styles.domainReadiness} key="readiness">
            <div className={styles.domainAddress}>
              <span><Globe2 size={22} aria-hidden="true" /></span>
              <div><strong>{domainConnection.name}</strong><small>Getting your address ready</small></div>
            </div>
            <div className={styles.domainMeter}>
              <span>Domain readiness</span><span>{progress}%</span>
              <div role="progressbar" aria-label="Domain readiness" aria-valuenow={progress}><i style={{ width: `${progress}%` }} /></div>
            </div>
            <ul className={styles.domainChecks}>
              {readiness.map(({ title, detail, icon: Icon, done, pending }) => (
                <li key={title}>
                  <Icon size={15} aria-hidden="true" />
                  <div><strong>{title}</strong><small>{detail}</small></div>
                  <Status tone={done ? "good" : pending ? "amber" : "neutral"}>{done ? "Ready" : pending ? "Checking" : "Waiting"}</Status>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className={styles.domainPicker} key="picker">
            <strong>Find a new address</strong>
            <div className={styles.domainSearch}><Search size={16} aria-hidden="true" /><span>northline</span></div>
            <ul className={styles.domainOptions}>
              {domainOptions.map((address, index) => (
                <li key={address} data-selected={selected && index === 0}>
                  <Globe2 size={16} aria-hidden="true" /><strong>{address}</strong>
                  <span>{selected && index === 0 ? <><Check size={13} aria-hidden="true" /> Selected</> : "Available"}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      <Card title="Domain setup" icon={ClipboardList} className={styles.domainStorySteps}>
        <ol className={styles.domainSteps}>
          <li data-current={!checking}><span>1</span><div><strong>Choose your address</strong><small>Find a domain that fits your business.</small></div></li>
          <li data-current={checking}><span>2</span><div><strong>Check the connection</strong><small>Vigil verifies DNS, HTTPS, and reachability.</small></div></li>
          <li><span>3</span><div><strong>See your domain details</strong><small>Review the connection and registration.</small></div></li>
        </ol>
      </Card>
    </div>
  );
}

function Domain({ story, playing }: { story: boolean } & StoryMotion) {
  return story ? <DomainConnection playing={Boolean(playing)} /> : <DomainWorkspace />;
}

function DomainWorkspace() {
  return (
    <div className={styles.moduleGrid}>
      <Card title="Website address" icon={Globe2} meta={<Status>Connected</Status>} className={styles.mainCard}>
        <div className={styles.domain}><span><Globe2 size={23} aria-hidden="true" /></span><div><strong>{domainConnection.name}</strong><p>Primary domain · Northline Studio</p></div></div>
        <p className={styles.bodyCopy}>Your domain points to your website and is ready to receive visitors.</p>
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Type</th><th scope="col">Host</th><th scope="col" className={styles.extraColumn}>Purpose</th><th scope="col">Status</th></tr></thead>
          <tbody>
            <tr><td>A</td><td>@</td><td className={styles.extraColumn}>Primary address</td><td><Status>Verified</Status></td></tr>
            <tr><td>CNAME</td><td>www</td><td className={styles.extraColumn}>Website alias</td><td><Status>Verified</Status></td></tr>
          </tbody>
        </table></div>
        <div className={styles.domainVerification}><div><ShieldCheck size={21} aria-hidden="true" /><strong>Connection verified</strong><p>DNS records and HTTPS are ready for the public website.</p></div><SiteChecks /></div>
        <div className={styles.cardFoot}><span>Last verified Nov 12 · 10:20 AM</span><PseudoAction>Check connection</PseudoAction></div>
      </Card>
      <div className={styles.moduleAside}>
        <Card title="Your domain is connected" icon={ShieldCheck} tone="insights"><SiteChecks /><p className={styles.bodyCopy}>The secure address is active and managed by Vigil.</p></Card>
        <Card title="Domain aliases" icon={Globe2}><List entries={[[domainConnection.name, "Primary"], [`www.${domainConnection.name}`, "Redirect"]]} /></Card>
      </div>
      <div className={styles.moduleLower}>
        <Card title="Managed hosting" icon={Box}><List entries={[["Environment", "Production"], ["Website", "Live", "good"]]} /></Card>
        <Card title="SSL certificate" icon={LockKeyhole}><List entries={[["HTTPS", "Active", "good"], ["Renewal", "Automatic"]]} /></Card>
        <Card title="Recent checks" icon={Activity}><List entries={[["DNS verified", "10:20 AM"], ["HTTPS verified", "10:21 AM"]]} /></Card>
      </div>
    </div>
  );
}

const leadStatuses = [
  ["New", "blue"], ["Contacted", "violet"], ["Booked", "good"], ["Won", "good"], ["New", "blue"],
] as const;

function LeadHub({ story, playing }: { story: boolean } & StoryMotion) {
  return story ? <LeadCapture playing={Boolean(playing)} /> : <LeadWorkspace />;
}

function InquiryPreview({ name, message }: { name: string; message?: string }) {
  return (
    <span className={styles.captureMessage}>
      <span className={styles.captureSender}><strong>{name}</strong><small>Just now</small></span>
      {message && <small className={styles.captureSnippet}>{message}</small>}
    </span>
  );
}

function LeadCapture({ playing }: { playing: boolean }) {
  const [arrived, setArrived] = useState(0);
  const newestFirst = leadArrivals.slice(0, playing ? arrived : leadArrivals.length).reverse();

  useEffect(() => {
    if (!playing) return;
    const timers = leadArrivals.map(({ at }, index) => window.setTimeout(() => setArrived(index + 1), at));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [playing]);

  const total = newestFirst.length;
  const firstLead = leadArrivals[0];

  return (
    <div className={styles.captureScene}>
      <div className={styles.captureNavigation}>
        <div className={styles.tabStrip}>
          <span data-current="true"><Inbox size={13} /> Inbox <b>{total}</b></span>
          <span><Mail size={13} /> Unread <b>{total}</b></span>
          <span><Settings2 size={13} /> Settings</span>
        </div>
        <span className={styles.capturePeriod}>Today <ChevronDown size={12} /></span>
      </div>
      <div className={styles.captureWorkspace}>
        <Card title="Customer inquiries" meta={<span className={styles.captureCount}>{total}</span>} className={styles.captureInbox}>
          <div className={styles.captureFilters}><span><Search size={13} /> Search inquiries…</span><span>All statuses <ChevronDown size={11} /></span></div>
          <div className={styles.captureList}>
            <div className={styles.captureColumns}><span>Contact / inquiry</span><span>Source</span><span>Status</span></div>
            <div className={styles.captureItems}>
              {total === 0 ? (
                <>
                  <div className={styles.captureEmpty}>
                    <span><Inbox size={20} aria-hidden="true" /></span>
                    <strong>Your next conversation starts here.</strong>
                    <small>Website inquiries appear in this inbox.</small>
                  </div>
                  {playing && (
                    <div className={styles.captureToast} aria-hidden="true" style={{ "--capture-arrival": `${firstLead.at}ms` } as CSSProperties}>
                      <span className={`${styles.portrait} ${styles.capturePortrait}`} data-person={firstLead.initials} />
                      <span><small>From your website</small><strong>New lead captured</strong><InquiryPreview name={firstLead.name} message={firstLead.message} /></span>
                      <ArrowDownLeft size={16} />
                    </div>
                  )}
                </>
              ) : (
                <ul aria-label="Newest inquiries first">
                  {newestFirst.map(({ initials, name, message, status }) => (
                    <li key={name} className={styles.captureRow} data-entering={playing || undefined}>
                      <div className={styles.captureRowInner}>
                        <div className={styles.captureColumns}>
                          <span className={styles.person}><span className={`${styles.portrait} ${styles.capturePortrait}`} data-person={initials} aria-hidden="true" /><InquiryPreview name={name} message={message} /></span>
                          <span className={styles.captureSource}><Globe2 size={11} aria-hidden="true" /> Website</span>
                          <span className={`${styles.captureCount} ${styles.captureStatus}`}>{status}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className={styles.captureFooter}><span>{total} inquiries · Most recent first</span><span><Check size={12} aria-hidden="true" /> All captured</span></div>
        </Card>
        <div className={styles.captureAside}>
          <Card title="Live activity" meta={<Bell size={13} aria-hidden="true" />} className={styles.captureFeed}>
            <p className={styles.captureDescription}>From your website to your workspace.</p>
            <div className={styles.captureActivity}>
              {total === 0 ? (
                <p className={styles.captureAwaiting}>Waiting for a website inquiry</p>
              ) : (
                <ul aria-label="Latest activity">
                  {newestFirst.map(({ name }) => (
                    <li key={name} className={styles.captureRow} data-entering={playing || undefined}>
                      <div className={styles.captureRowInner}>
                        <div className={styles.person}>
                          <span className={styles.captureMail}><Mail size={13} aria-hidden="true" /></span>
                          <InquiryPreview name={name} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className={styles.captureFeedFooter}><Activity size={12} aria-hidden="true" /> {total ? `${total} new conversations` : "Ready for your next inquiry"}</p>
          </Card>
          <Card title="In the spotlight" className={styles.captureFeature}>
            <div className={styles.captureSpotlight} aria-hidden="true" />
            <div className={styles.captureConnection}><strong>{productStory.item.name}</strong><span>Northline collection</span></div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function LeadWorkspace() {
  return (
    <div className={styles.moduleGrid}>
      <Card title="Inquiries" icon={Inbox} meta={<span className={styles.count}>{leadArrivals.length}</span>} className={styles.mainCard}>
        <div className={styles.accountStrip}><Globe2 size={14} aria-hidden="true" /> Northline Studio <Status>Capturing inquiries</Status></div>
        <TabStrip items={["Inbox", "Unread 2", "Settings"]} selected="Inbox" />
        <div className={styles.filters} aria-hidden="true"><span><Search size={14} /> Search inquiries</span><span>All statuses <ChevronDown size={12} /></span></div>
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Contact</th><th scope="col" className={styles.extraColumn}>Website / source</th><th scope="col">Status</th><th scope="col" className={styles.extraColumn}>Received</th></tr></thead>
          <tbody>{leadArrivals.map(({ initials, name, subject, time, status, tone }, index) => {
            const [shownStatus, shownTone] = leadStatuses[index] ?? [status, tone];
            return (
              <tr key={name} data-selected={initials === "JL"}>
                <td><span className={styles.person}><span className={styles.portrait} data-person={initials} aria-hidden="true" /><span><strong>{name}</strong><small>{subject}</small></span></span></td>
                <td className={styles.extraColumn}>Contact form<small>Northline Studio</small></td><td><Status tone={shownTone}>{shownStatus}</Status></td><td className={styles.extraColumn}>{time}</td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </Card>
      <div className={styles.moduleAside}>
        <Card title="Jordan Lee" icon={Mail} meta={<Status tone="blue">New</Status>}>
          <div>
            <div className={styles.message}><strong>Studio consultation</strong><p>Hi Northline, could we talk about a new studio space?</p><small>Website inquiry · 9:41 AM</small></div>
            <div className={styles.message}><strong>Follow-up note</strong><p>Sent Jordan the link to book a discovery call.</p></div>
            <List entries={[["Status", "New", "blue"], ["Assigned to", "Northline Studio"]]} />
          </div>
          <div className={styles.cardFoot}><PseudoAction>Reply by email <ArrowUpRight size={12} aria-hidden="true" /></PseudoAction></div>
        </Card>
        <Card title="Contact details" icon={Inbox}><List entries={[["Received via", "Contact form"], ["Website", "Northline Studio"]]} /></Card>
      </div>
      <div className={styles.moduleLower}>
        <Card title="New inquiries" icon={Mail}><List entries={[["Need a first reply", "2", "blue"]]} /></Card>
        <Card title="Follow-up" icon={Clock3}><List entries={[["Contacted", "1", "violet"], ["Booked", "1", "good"]]} /></Card>
        <Card title="Website form" icon={Globe2}><List entries={[["Contact form", "Connected", "good"]]} /></Card>
      </div>
    </div>
  );
}

const appointments = [
  { day: 1, slot: 0, name: "Site review", customer: "Morgan Chen", time: "9:00 AM", tone: "violet" },
  { day: 2, slot: 1, name: "Discovery call", customer: "Jordan Lee", time: "10:30 AM", tone: "good" },
  { day: 3, slot: 2, name: "Studio visit", customer: "Avery Brooks", time: "1:00 PM", tone: "amber" },
  { day: 4, slot: 0, name: "Design consultation", customer: "Drew Torres", time: "9:30 AM", tone: "blue" },
] as const;

function Bookings({ story, playing }: { story: boolean } & StoryMotion) {
  return story ? <BookingAgenda playing={Boolean(playing)} /> : <BookingWorkspace />;
}

const scheduled = [
  { hour: "9 AM", name: "Site review", customer: "Morgan Chen", initials: "MC", time: "9:00–9:30 AM", tone: "violet", note: "Let’s review the latest changes to the site." },
  { hour: "10 AM", name: discoveryBooking.service, customer: discoveryBooking.customer, initials: discoveryBooking.initials, time: discoveryBooking.time, tone: "good", note: "I’d love to talk about a new studio space." },
  { hour: "11 AM", name: "Collection consultation", customer: "Drew Torres", initials: "DT", time: "11:00–11:30 AM", tone: "blue" },
  { hour: "12 PM", name: null },
  { hour: "1 PM", name: "Studio visit", customer: "Avery Brooks", initials: "AB", time: "1:00–1:30 PM", tone: "amber" },
] as const;

function BookingAgenda({ playing }: { playing: boolean }) {
  const [arrival, setArrival] = useState(false);
  const [selected, setSelected] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const showBooking = !playing || arrival;
  const showDiscovery = !playing || selected;
  const bookingConfirmed = !playing || confirmed;
  const details = showDiscovery ? scheduled[1] : scheduled[0];
  const detailPending = showDiscovery && !bookingConfirmed;

  useEffect(() => {
    if (!playing) return;
    const events = [
      window.setTimeout(() => setArrival(true), discoveryBooking.arrival),
      window.setTimeout(() => setSelected(true), discoveryBooking.selection),
      window.setTimeout(() => setConfirmed(true), discoveryBooking.confirmation),
    ];
    return () => events.forEach((timer) => window.clearTimeout(timer));
  }, [playing]);

  return (
    <div className={styles.bookingScene}>
      <div className={styles.bookingNavigation}>
        <TabStrip items={["Calendar", "Requests", "History", "Setup"]} selected="Calendar" />
        <Status>Online bookings enabled</Status>
      </div>
      <div className={styles.bookingWorkspace}>
        <Card title={discoveryBooking.day} icon={CalendarDays} className={styles.agendaCard}>
          <div className={styles.agendaTools}><span>November 2026</span><span>Day view <ChevronDown size={12} aria-hidden="true" /></span></div>
          <ul className={styles.agenda} aria-label="Appointments by time">
            {scheduled.map((appointment) => {
              const { hour, name } = appointment;
              const incoming = name === discoveryBooking.service;
              const pending = incoming && !bookingConfirmed;
              return (
                <li key={hour} data-open-slot={!name || undefined}>
                  <span className={styles.agendaHour}>{hour}</span>
                  {!name || (incoming && !showBooking)
                    ? <span data-dock-target={incoming ? "booking" : undefined} className={styles.agendaOpen}>Open slot</span>
                    : <span className={styles.agendaEvent} data-tone={pending ? "blue" : appointment.tone} data-entering={incoming && playing || undefined} data-selected={details.name === name}>
                        <span className={styles.portrait} data-person={appointment.initials} aria-hidden="true" />
                        <span><strong>{name}</strong><small>{appointment.customer} · {appointment.time}</small></span>
                        <Status tone={pending ? "blue" : "good"}>{pending ? "Received" : "Confirmed"}</Status>
                      </span>}
                </li>
              );
            })}
          </ul>
          <div className={styles.agendaFooter}>
            <span><Check size={13} aria-hidden="true" /> {bookingConfirmed ? "4" : "3"} confirmed</span>
            <span>New York · EST</span>
          </div>
        </Card>
        <Card title="Appointment details" icon={CalendarDays} className={styles.agendaDetails}>
          <div key={details.customer} className={styles.agendaContact}>
            <span className={styles.portrait} data-person={details.initials} aria-hidden="true" />
            <div><strong>{details.customer}</strong><span>{details.name}</span></div>
            <Status tone={detailPending ? "blue" : "good"}>{detailPending ? "Received" : "Confirmed"}</Status>
          </div>
          <ul className={styles.agendaMetadata}>
            <li><CalendarDays size={15} aria-hidden="true" /> {discoveryBooking.day}</li>
            <li><Clock3 size={15} aria-hidden="true" /> {details.time} EST <small>30 min</small></li>
            <li><Globe2 size={15} aria-hidden="true" /> Northline website <small>Source</small></li>
          </ul>
          <div className={styles.agendaNote}><strong>Customer note</strong><p>{details.note}</p></div>
          <div className={styles.agendaActions}>
            <PseudoAction><CalendarDays size={13} aria-hidden="true" /> Change time</PseudoAction>
            <PseudoAction>Cancel</PseudoAction>
          </div>
        </Card>
      </div>
    </div>
  );
}

function BookingWorkspace() {
  const bookingStatus = "Confirmed";
  const bookingTone = "good";
  return (
    <div className={styles.moduleGrid}>
      <Card title="Bookings" icon={CalendarDays} meta={<Status>Online bookings enabled</Status>} className={styles.mainCard}>
        <TabStrip items={["Calendar", "Requests", "History", "Setup"]} selected="Calendar" />
        <div className={styles.calendarTools}><span><ChevronLeft size={13} aria-hidden="true" /> Nov 16–20, 2026 <ChevronRight size={13} aria-hidden="true" /></span><span>Day <b>Week</b> Month</span></div>
        <div className={styles.calendar}>
          {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day, index) => (
            <div key={day} className={styles.calendarDay} data-current={index === 2}>
              <div>{day} <strong>{index + 16}</strong></div>
              {[0, 1, 2].map((slot) => {
                const appointment = appointments.find((entry) => entry.day === index && entry.slot === slot);
                const discovery = appointment?.customer === "Jordan Lee";
                return <div className={styles.calendarSlot} key={slot}>{appointment && (
                  <div className={styles.event} data-tone={discovery ? bookingTone : appointment.tone}>
                    <small>{appointment.time}</small><strong>{appointment.name}</strong>
                    <small>{appointment.customer}</small>
                  </div>
                )}</div>;
              })}
            </div>
          ))}
        </div>
        <div className={styles.mobileAppointments}><List entries={[["Discovery call · Jordan Lee", bookingStatus, bookingTone], ["Studio visit · Avery Brooks", "Pending", "amber"]]} /></div>
      </Card>
      <div className={styles.moduleAside}>
        <Card title="Appointment details" icon={CalendarDays} meta={<Status tone={bookingTone}>{bookingStatus}</Status>}>
          <div className={styles.blockCallout}><span>Wednesday, November 18</span><strong>Discovery call</strong><p>10:30 AM · 30 minutes</p></div>
          <List entries={[["Customer", "Jordan Lee"], ["Service", "Discovery call"], ["Timezone", "America/New_York"]]} />
        </Card>
        <Card title="Availability" icon={Clock3}><List entries={[["Monday–Friday", "9 AM–5 PM"], ["Booking widget", "Enabled", "good"]]} /></Card>
      </div>
      <div className={styles.moduleLower}>
        <Card title="Requests" icon={Inbox}><List entries={[["Waiting for confirmation", "1", "amber"]]} /></Card>
        <Card title="Upcoming" icon={CalendarDays}><List entries={[["Confirmed this week", "3", "good"]]} /></Card>
        <Card title="Booking settings" icon={Settings2}><List entries={[["Booking type", "Appointments"]]} /></Card>
      </div>
    </div>
  );
}

const collectionProducts = [
  { name: "Ember bowl", category: "Ceramics", price: "$36", status: "Published", tone: "good", photo: "ember" },
  { name: "Blue Study No. 02", category: "Art prints", price: "$48", status: "Draft", tone: "amber", photo: "print" },
  { name: "Limestone arch", category: "Sculpture", price: "$92", status: "Published", tone: "good", photo: "arch" },
  { name: "Ink bud vase", category: "Ceramics", price: "$42", status: "Published", tone: "good", photo: "ink" },
  { name: "Ripple platter", category: "Ceramics", price: "$72", status: "Draft", tone: "amber", photo: "platter" },
  { name: "Cairn sculpture", category: "Sculpture", price: "$58", status: "Published", tone: "good", photo: "cairn" },
] as const;

const products = [productStory.item, ...collectionProducts] as const;
const categories = [...new Set(products.map(({ category }) => category))];
const compactCatalogQuery = "(min-width: 48rem) and (max-height: 52rem)";

function subscribeCompactCatalog(onChange: () => void) {
  const media = window.matchMedia(compactCatalogQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function CatalogCell({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <td className={className}>
      <div className={styles.catalogCell}>
        <div className={styles.catalogCellClip}><div className={styles.catalogCellBody}>{children}</div></div>
      </div>
    </td>
  );
}

function Products({ story, playing, productAdded = true }: { story: boolean } & StoryMotion) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [category, setCategory] = useState("All categories");
  const [sort, setSort] = useState("Catalog order");
  const [page, setPage] = useState(1);
  const compact = useSyncExternalStore(subscribeCompactCatalog, () => matchMedia(compactCatalogQuery).matches, () => false);
  const pageSize = story ? (compact ? 4 : 5) : products.length;
  const available = productAdded ? products : collectionProducts;
  const published = available.filter(({ status }) => status === "Published").length;
  const draftCount = available.filter(({ status }) => status === "Draft").length;
  const visible = available.filter((item) => (
    (status === "All statuses" || item.status === status)
    && (category === "All categories" || item.category === category)
    && item.name.toLowerCase().includes(query.trim().toLowerCase())
  ));
  if (sort !== "Catalog order") visible.sort((a, b) => sort === "Name A–Z" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages);
  const awaitingProduct = story && playing && !productAdded;
  const rows = visible.slice((current - 1) * pageSize, current * pageSize - Number(awaitingProduct));

  return (
    <div className={`${styles.moduleGrid} ${styles.catalogWorkspace}`}>
      <Card title="Product catalog" icon={Package} meta={story ? <span className={styles.catalogAdd}><Plus size={14} aria-hidden="true" /> Add product</span> : <span className={styles.count}>{available.length}</span>} className={styles.mainCard}>
        <div className={styles.productIntro}><span>Manage listings, media, pricing labels and publication.</span><Status tone="neutral">Products Lite</Status></div>
        <TabStrip items={["Overview", "Catalog", "Collections"]} selected="Catalog" />
        <div className={styles.productFilters}>
          <label><Search size={13} aria-hidden="true" /><input aria-label="Search sample products" type="search" placeholder="Search products…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
          <select aria-label="Product status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>{["All statuses", "Published", "Draft", "Archived"].map((label) => <option key={label}>{label}</option>)}</select>
          <select aria-label="Product category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>{["All categories", ...categories].map((label) => <option key={label}>{label}</option>)}</select>
          <select aria-label="Product sort" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>{["Catalog order", "Name A–Z", "Name Z–A"].map((label) => <option key={label}>{label}</option>)}</select>
        </div>
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Product</th><th scope="col" className={styles.extraColumn}>Category / collection</th><th scope="col">Price</th><th scope="col">Status</th></tr></thead>
          <tbody data-awaiting-product={awaitingProduct || undefined}>{rows.map(({ name, category, price, status, tone, photo }) => (
            <tr key={name} data-animated-product={playing && name === productStory.item.name || undefined}>
              <CatalogCell><span className={styles.person}><span className={styles.itemPhoto} data-photo={photo} aria-hidden="true" /><span><strong>{name}</strong><small>{category}</small></span></span></CatalogCell>
              <CatalogCell className={styles.extraColumn}>{category}<small>Northline collection</small></CatalogCell>
              <CatalogCell>{price}</CatalogCell>
              <CatalogCell><Status tone={tone}>{status}</Status></CatalogCell>
            </tr>
          ))}</tbody>
        </table></div>
        {!visible.length && <p className={styles.empty}>No products match these filters.</p>}
        <div className={styles.cardFoot}><span role="status">{visible.length} products · Page {current} of {pages}</span>
          <div className={styles.pagination}><button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><button type="button" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></div></div>
      </Card>
      <div className={styles.moduleAside}>
        <Card title="Your website catalog" icon={Store} tone="website" className={styles.catalogFeature}>
          <div className={styles.catalogPhoto} aria-hidden="true" />
          <div className={styles.blockCallout}><strong>Northline collection</strong><p>Native products published to your website.</p></div>
          <List entries={[["Published products", String(published), "good"], ["Draft changes", String(draftCount), "amber"]]} />
        </Card>
        <Card title="Collections" icon={LayoutGrid}><List entries={[["Northline collection", `${available.length} products`]]} /></Card>
      </div>
      {!story && <div className={styles.moduleLower}>
        <Card title="Catalog products" icon={Package}><List entries={[["Listings", String(available.length)]]} /></Card>
        <Card title="Published products" icon={Globe2}><List entries={[["Visible on your website", String(published), "good"]]} /></Card>
        <Card title="Draft changes" icon={FileText}><List entries={[["Awaiting publication", String(draftCount), "amber"]]} /></Card>
      </div>}
    </div>
  );
}

function ContentHub() {
  return (
    <div className={styles.moduleGrid}>
      <Card title="Website content" icon={FileText} meta={<Status tone="neutral">Northline Studio</Status>} className={styles.mainCard}>
        <TabStrip items={["All entries", "Drafts (1)", "Trash (0)"]} selected="All entries" />
        <div className={styles.filters} aria-hidden="true"><span><Search size={14} /> Find an entry…</span><span><Table2 size={13} /> Table</span><span><LayoutGrid size={13} /> Entry feed</span></div>
        <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th scope="col">Entry</th><th scope="col">Status</th><th scope="col" className={styles.extraColumn}>Category</th><th scope="col" className={styles.extraColumn}><span className="sr-only">Edit</span></th></tr></thead>
          <tbody>{[["Studio services", "Published", "Services"], ["Behind the collection", "Draft", "Journal"], ["Winter studio hours", "Published", "Site information"], ["Working with Northline", "Published", "Studio"]].map(([title, status, category]) => (
            <tr key={title}><td><span className={styles.person}><span className={styles.avatar} data-tone="violet"><FileText size={14} aria-hidden="true" /></span><strong>{title}</strong></span></td><td><Status tone={status === "Draft" ? "amber" : "good"}>{status}</Status></td><td className={styles.extraColumn}>{category}</td><td className={styles.extraColumn}><PenLine size={13} aria-hidden="true" /></td></tr>
          ))}</tbody>
        </table></div>
        <div className={styles.cardFoot}><span>Publication options</span><PseudoAction>+ Add entry</PseudoAction></div>
      </Card>
      <div className={styles.moduleAside}>
        <Card title="Unpublished changes" icon={FileText} tone="insights">
          <div className={styles.blockCallout}><strong>1 unpublished change</strong><p>Your drafts are saved. The published website is unchanged.</p></div>
          <List entries={[["Behind the collection", "Draft", "amber"]]} />
        </Card>
        <Card title="Published activity" icon={Clock3}><List entries={[["Studio services", "Today"], ["Winter studio hours", "Nov 14"]]} /></Card>
      </div>
      <div className={styles.moduleLower}>
        <Card title="Journal" icon={FileText}><List entries={[["Behind the collection", "Draft", "amber"]]} /></Card>
        <Card title="Services" icon={Box}><List entries={[["Studio services", "Published", "good"]]} /></Card>
        <Card title="Website details" icon={Globe2}><List entries={[["Winter studio hours", "Published", "good"]]} /></Card>
      </div>
    </div>
  );
}

export const workspacePanels = {
  overview: Overview,
  website: Website,
  domain: Domain,
  "lead-hub": LeadHub,
  bookings: Bookings,
  products: Products,
  "content-hub": ContentHub,
};
