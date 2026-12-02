"use client";

import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  ArrowUpRight, BarChart3, CalendarDays, Check, ChevronDown, ClipboardList, CreditCard, Crown,
  FileText, Folder, Globe2, ImagePlus, Inbox, LayoutDashboard, Lock, Moon, Package, PanelLeftClose,
  PanelsTopLeft, RefreshCw, Settings, Sparkles, Sun, X,
} from "lucide-react";
import { useSiteTheme, type SiteTheme } from "@/components/ui/useSiteTheme";
import { VirtueOrb } from "@/components/vigil/VirtueOrb";
import { VirtueSpeech } from "@/components/vigil/VirtueSpeech";
import { workspacePanels } from "./VigilWorkspacePanels";
import { designReview, discoveryBooking, domainConnection, productStory, storyGuides, type DesignReviewPhase, type StoryView } from "./dashboard-story";
import styles from "./vigil-workspace-preview.module.css";

const modules = {
  overview: { label: "Overview", icon: LayoutDashboard, href: "#overview" },
  website: { label: "Website Preview", icon: PanelsTopLeft, href: "#outcomes" },
  "content-hub": { label: "Content Hub", icon: FileText, href: "#content-hub", premium: true },
  domain: { label: "Domain", icon: Globe2, href: "#outcomes" },
  "lead-hub": { label: "Lead Hub", icon: Inbox, href: "#lead-hub" },
  bookings: { label: "Bookings", icon: CalendarDays, href: "#bookings", premium: true },
  products: { label: "Products", icon: Package, href: "#products" },
} satisfies Record<keyof typeof workspacePanels, { label: string; icon: typeof Package; href: string; premium?: boolean }>;

type View = keyof typeof modules;
const overviewViews = ["overview"] as const;
const websiteViews = ["website", "content-hub", "domain"] as const;
const growViews = ["lead-hub", "bookings", "products"] as const;
const productViews = [...overviewViews, ...websiteViews, ...growViews];
const chapters = ["website", "domain", "lead-hub", "bookings", "products", "overview"] as const;
const chapterLabels = ["Build", "Launch", "Respond", "Book", "Products", "Improve"] as const;

const sidebarQuery = "(min-width: 48rem)";
const storySidebarQuery = "(min-width: 48rem) and (height > 32rem)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const pointerMotionQuery = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

function subscribeMedia(query: string, onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const subscribeProductSidebar = (onChange: () => void) => subscribeMedia(sidebarQuery, onChange);
const subscribeStorySidebar = (onChange: () => void) => subscribeMedia(storySidebarQuery, onChange);
const subscribeReducedMotion = (onChange: () => void) => subscribeMedia(reducedMotionQuery, onChange);

type PreviewProps = { variant?: "product" } | {
  variant: "story";
  chapter: number;
  playing: boolean;
  onSelectChapter: (index: number) => void;
};

function DockingCard({ arrival, children }: {
  arrival: number;
  children: ReactNode;
}) {
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = card.current;
    const stage = element?.parentElement;
    const destination = stage?.parentElement?.querySelector<HTMLElement>(
      `[role="tabpanel"]:not([inert]) [data-dock-target="booking"]`,
    );
    if (!element || !stage || !destination) return;
    function place() {
      if (!stage || !destination || !element || !destination.isConnected) return;
      const area = stage.getBoundingClientRect();
      const slot = destination.getBoundingClientRect();
      // Land the leading portrait or thumbnail on the first cell of the actual row.
      const x = slot.left - area.left + 4;
      const y = slot.top - area.top + 2;
      const width = element.offsetWidth;
      const fromX = Math.max(6, Math.min(area.width - width - 6, x + slot.width * .43));
      const fromY = Math.max(8, Math.min(area.height - element.offsetHeight - 8, y - 62));
      element.style.left = fromX + "px";
      element.style.top = fromY + "px";
      element.style.setProperty("--travel-x", (x - fromX) + "px");
      element.style.setProperty("--travel-y", (y - fromY) + "px");
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  return <div ref={card} className={styles.dockingCard} aria-hidden="true"
    style={{ "--flight-delay": `${arrival - 1650}ms` } as CSSProperties}>{children}</div>;
}

function StoryConfirmation({ at, title, result, description, children }: {
  at: number;
  title: string;
  result: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.storyCelebration} aria-hidden="true" style={{ "--confirmation-at": `${at}ms` } as CSSProperties}>
      <div className={styles.confirmationCard}>
        <div className={styles.reservationBrand}><span className={styles.northlineMark} />Northline Studio</div>
        <div className={styles.confetti}>{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</div>
        <span className={styles.confirmationCheck}><Check size={24} /></span>
        <strong>{title} <span>{result}</span></strong>
        <p>{description}</p>
        <div className={styles.confirmationDetails}>{children}</div>
      </div>
    </div>
  );
}

function ProductType({ text, start, pace }: { text: string; start: number; pace: number }) {
  return <span>{Array.from(text, (letter, index) => (
    <span key={index} className={styles.composerLetter} style={{ animationDelay: `${start + index * pace}ms` }}>{letter}</span>
  ))}</span>;
}

function ProductComposer() {
  const { item, opensAt, imageAt, titleAt, descriptionAt, priceAt, publishAt, addedAt } = productStory;
  return (
    <div className={styles.composerOverlay} aria-hidden="true" style={{
      "--composer-open": `${opensAt}ms`,
      "--composer-image": `${imageAt}ms`,
      "--composer-publish": `${publishAt}ms`,
      "--composer-exit": `${addedAt - 220}ms`,
    } as CSSProperties}>
      <div className={styles.productComposer}>
        <div className={styles.composerHeading}><Package size={19} /><strong>Add product</strong><X size={17} /></div>
        <div className={styles.composerBody}>
          <div className={styles.composerMedia}>
            <b>Product image</b>
            <div className={styles.composerUpload}>
              <span className={styles.composerUploadPrompt}><ImagePlus size={22} /> Add image</span>
              <span className={`${styles.itemPhoto} ${styles.composerImage}`} data-photo={item.photo} />
            </div>
            <span className={styles.composerFilename}><Check size={13} /> arc-vessel.webp</span>
          </div>
          <div className={styles.composerFields}>
            <div><b>Title</b><div className={styles.composerField}><ProductType text={item.name} start={titleAt} pace={53} /></div></div>
            <div><b>Description</b><div className={`${styles.composerField} ${styles.composerDescription}`}><ProductType text={item.description} start={descriptionAt} pace={25} /></div></div>
            <div className={styles.composerPair}>
              <div><b>Price</b><div className={styles.composerField}><ProductType text={item.price} start={priceAt} pace={75} /></div></div>
              <div><b>Category</b><div className={styles.composerField}><ProductType text={item.category} start={priceAt + 200} pace={28} /></div></div>
            </div>
          </div>
        </div>
        <div className={styles.composerFooter}>
          <span>Cancel</span>
          <span className={styles.composerSubmit}><span><Check size={14} /> Publish product</span><span><Check size={14} /> Product added</span></span>
        </div>
      </div>
    </div>
  );
}

const reviewMilestones = [
  [designReview.readyAt, "ready"],
  [designReview.opensAt, "reviewing"],
  [designReview.approvesAt, "approved"],
  [designReview.locksAt, "locked"],
] as const;

function DesignReviewOverlay({ approved }: { approved: boolean }) {
  return (
    <div className={styles.designReviewOverlay} data-approved={approved} aria-hidden="true"
      style={{
        "--review-window": `${designReview.locksAt - designReview.opensAt}ms`,
        "--approve-press": `${designReview.approvesAt - designReview.opensAt - 280}ms`,
      } as CSSProperties}>
      <div className={styles.designReviewDialog}>
        <div className={styles.reservationBrand}><span className={styles.northlineMark} />Northline Studio</div>
        <div className={styles.designReviewPrompt}>
          <span className={styles.designReviewIcon}><PanelsTopLeft size={24} /></span>
          <strong>Review your website</strong>
          <p>Approve the design to lock it in for launch.</p>
          <div className={styles.designReviewActions}>
            <span>Request changes</span>
            <span><Check size={15} /> Approve design</span>
          </div>
        </div>
        <div className={styles.designReviewApproved}>
          <span className={styles.designReviewIcon}><Lock size={24} /></span>
          <strong>Design approved</strong>
          <p>Your design is locked in and ready to publish once the domain is connected.</p>
        </div>
      </div>
    </div>
  );
}

const virtueRetractMs = 155;
const virtueMoveMs = 440;

function VirtueStoryGuide({ view, playing }: { view: StoryView; playing: boolean }) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
  const [pose, setPose] = useState<{ view: StoryView; open: boolean }>({ view, open: false });
  const [message, setMessage] = useState<{ view: StoryView; run: number }>();
  const [speakingRun, setSpeakingRun] = useState<number>();

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const move = window.setTimeout(() => setPose({ view, open: false }), virtueRetractMs);
    const reopen = window.setTimeout(() => {
      setMessage((previous) => ({ view, run: (previous?.run ?? 0) + 1 }));
      setPose({ view, open: true });
    }, virtueRetractMs + virtueMoveMs);
    return () => {
      window.clearTimeout(move);
      window.clearTimeout(reopen);
    };
  }, [playing, reducedMotion, view]);

  const open = playing && (reducedMotion || (pose.view === view && pose.open));
  const talking = open && !reducedMotion && message !== undefined && message.run === speakingRun;

  return (
    <div className={styles.virtueGuide} data-position={reducedMotion ? view : pose.view}
      data-open={open} data-visible={playing} aria-hidden="true"
      style={{ "--virtue-travel": `${virtueMoveMs}ms` } as CSSProperties}>
      <div className={styles.virtueAvatar}><VirtueOrb state={talking ? "talking" : "idle"} label="" /></div>
      <div className={styles.virtueBubble}>
        {reducedMotion ? <p>{storyGuides[view]}</p> : message && (
          <VirtueSpeech key={message.run} lines={[{ text: storyGuides[message.view] }]}
            size="compact" align="left" wordDelay={53} startDelay={100}
            onStart={() => setSpeakingRun(message.run)} onDone={() => setSpeakingRun(undefined)} />
        )}
      </div>
    </div>
  );
}

function StoryPanel({ view, playing, overlayHost }: {
  view: StoryView;
  playing: boolean;
  overlayHost: HTMLDivElement | null;
}) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
  const [productAdded, setProductAdded] = useState(false);
  const [review, setReview] = useState<DesignReviewPhase>("building");
  const animating = playing && !reducedMotion;
  const reviewPhase = animating ? review : "locked";
  const showReview = view === "website" && animating && (reviewPhase === "reviewing" || reviewPhase === "approved");
  const Panel = workspacePanels[view];

  useEffect(() => {
    if (!animating || view !== "website") return;
    const timers = reviewMilestones.map(([at, phase]) => window.setTimeout(() => setReview(phase), at));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [animating, view]);

  useEffect(() => {
    if (!animating || view !== "products") return;
    const publish = window.setTimeout(() => setProductAdded(true), productStory.addedAt);
    return () => window.clearTimeout(publish);
  }, [animating, view]);

  return (
    <div className={styles.panelContent} data-story-playing={animating}>
      <div className={styles.panelHeading}><h2>{modules[view].label}</h2></div>
      {overlayHost && createPortal(
        <>
          {showReview && <DesignReviewOverlay approved={reviewPhase === "approved"} />}
          {view === "products" && animating && !productAdded && <ProductComposer />}
          {view === "domain" && animating && (
            <StoryConfirmation at={domainConnection.celebrateAt} title={domainConnection.name} result="now connected." description="Your approved design is ready to publish.">
              <Globe2 size={17} />
              <div className={styles.domainConfirmationAddress}><b>{domainConnection.name}</b><small>DNS verified · HTTPS active</small></div>
            </StoryConfirmation>
          )}
          {view === "bookings" && animating && (
            <>
              <DockingCard arrival={discoveryBooking.arrival}>
                <span className={styles.portrait} data-person={discoveryBooking.initials} />
                <div><small>New booking received</small><strong>{discoveryBooking.service}</strong><p>{discoveryBooking.customer} · {discoveryBooking.time}</p></div>
                <CalendarDays size={17} />
              </DockingCard>
              <StoryConfirmation at={discoveryBooking.confirmation} title="Booking" result="confirmed." description="Already on Northline’s calendar.">
                <span className={styles.portrait} data-person={discoveryBooking.initials} />
                <div><b>{discoveryBooking.customer}</b><small>{discoveryBooking.service}</small></div>
                <div><b>{discoveryBooking.day}</b><small>{discoveryBooking.time}</small></div>
              </StoryConfirmation>
            </>
          )}
        </>,
        overlayHost,
      )}
      <div className={styles.storyBody} inert>
        <Panel story playing={animating} productAdded={view === "products" ? !animating || productAdded : undefined} reviewPhase={view === "website" ? reviewPhase : undefined} />
      </div>
    </div>
  );
}

export function VigilWorkspacePreview(props: PreviewProps) {
  const story = props.variant === "story";
  const views: readonly View[] = story ? chapters : productViews;
  const [localActive, setLocalActive] = useState(0);
  const [replay, setReplay] = useState(0);
  const active = views[story ? props.chapter : localActive];
  const select = story ? props.onSelectChapter : setLocalActive;
  const [previewTheme, setPreviewTheme] = useState<SiteTheme>();
  const siteTheme = useSiteTheme();
  const nextTheme = (previewTheme ?? siteTheme) === "dark" ? "light" : "dark";
  const ThemeIcon = nextTheme === "light" ? Sun : Moon;
  const vertical = useSyncExternalStore(
    story ? subscribeStorySidebar : subscribeProductSidebar,
    () => window.matchMedia(story ? storySidebarQuery : sidebarQuery).matches,
    () => false,
  );
  const frameRef = useRef<HTMLDivElement>(null);
  const [overlayHost, setOverlayHost] = useState<HTMLDivElement | null>(null);
  const id = useId();

  function activate(view: View) {
    if (story && view === active) setReplay((previous) => previous + 1);
    else select(views.indexOf(view));
  }

  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="tab"]'));
    const current = tabs.findIndex((tab) => tab === event.target);
    if (current === -1) return;
    const previousKey = vertical ? "ArrowUp" : "ArrowLeft";
    const nextKey = vertical ? "ArrowDown" : "ArrowRight";
    let next: number;
    switch (event.key) {
      case previousKey: next = (current - 1 + tabs.length) % tabs.length; break;
      case nextKey: next = (current + 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const nextTab = tabs[next];
    nextTab.focus({ preventScroll: true });
    activate(nextTab.dataset.view as View);
  }

  function movePreview(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || !window.matchMedia(pointerMotionQuery).matches) return;
    const frame = frameRef.current;
    if (!frame) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    frame.style.setProperty("--mouse-x", `${((event.clientX - left) / width - .5) * 1.65}deg`);
    frame.style.setProperty("--mouse-y", `${((event.clientY - top) / height - .5) * -1.65}deg`);
  }

  function resetPreview() {
    frameRef.current?.style.removeProperty("--mouse-x");
    frameRef.current?.style.removeProperty("--mouse-y");
  }

  function tab(view: View) {
    const viewInfo = modules[view];
    const Icon = viewInfo.icon;
    const label = story && !vertical ? chapterLabels[views.indexOf(view)] : viewInfo.label;
    return (
      <button key={view} id={`${id}-${view}-tab`} type="button" role="tab" data-view={view} className={styles.tab} title={story && view === active ? "Replay this chapter" : undefined} aria-selected={view === active} aria-controls={`${id}-${view}-panel`} tabIndex={view === active ? 0 : -1} onClick={() => activate(view)}>
        <Icon size={16} aria-hidden="true" />
        <span>{label}</span>
        {vertical && "premium" in viewInfo && <Crown size={13} className={styles.premium} aria-hidden="true" />}
      </button>
    );
  }

  return (
    <figure className={`${styles.preview} ${story ? styles.story : styles.product}`} data-workspace-brand="northline" data-preview-theme={previewTheme} aria-label="Vigil dashboard demo" onPointerMove={movePreview} onPointerLeave={resetPreview}>
      <div ref={frameRef} className={styles.frame} data-preview-frame>
        <div className={styles.identity}>
          <span className={styles.brandIcon} aria-hidden="true"><span className={styles.northlineMark} /></span>
          <span><strong>Northline Studio</strong><small>Demo workspace</small></span>
        </div>
        <div className={styles.tabs} role="tablist" aria-label={story ? "Vigil story chapters" : "Vigil dashboard views"} aria-orientation={vertical ? "vertical" : "horizontal"} onKeyDown={handleTabKey}>
          {vertical ? <>
            {tab("overview")}
            <div className={styles.navGroup} aria-hidden="true">Website <ChevronDown size={13} /></div>
            {tab("website")}
            {story ? <span className={styles.navContext} aria-hidden="true"><FileText size={16} /> Content Hub <Crown size={13} className={styles.premium} /></span> : tab("content-hub")}
            <span className={styles.navContext} aria-hidden="true"><Folder size={16} /> Files</span>
            <span className={styles.navContext} aria-hidden="true"><ClipboardList size={16} /> Requests <Crown size={13} className={styles.premium} /></span>
            {tab("domain")}
            <span className={styles.navContext} aria-hidden="true"><CreditCard size={16} /> Subscription</span>
            <div className={styles.navGroup} aria-hidden="true">Grow <ChevronDown size={13} /></div>
            {growViews.map(tab)}
            <span className={styles.navContext} aria-hidden="true" data-unavailable><BarChart3 size={16} /> Insights <Lock size={11} /><small>Soon</small></span>
            <span className={styles.navContext} aria-hidden="true" data-unavailable><Sparkles size={16} /> Virtue <Lock size={11} /><small>Soon</small></span>
            <div className={styles.navRule} aria-hidden="true" />
            <span className={styles.navContext} aria-hidden="true"><CreditCard size={16} /> Purchases</span>
            <span className={styles.navContext} aria-hidden="true"><Settings size={16} /> Settings</span>
          </> : views.map(tab)}
        </div>
        <div className={styles.sidebarFoot} aria-hidden="true"><span className={styles.member}><span className={styles.northlineMark} /></span> Northline Studio</div>
        <div className={styles.topbar}>
          <div className={styles.breadcrumb}><PanelLeftClose size={15} aria-hidden="true" /><strong>{modules[active].label}</strong></div>
          <span className={styles.demo}><i aria-hidden="true" />Sample data</span>
          {story ? <RefreshCw className={styles.refresh} size={13} aria-hidden="true" /> : <button type="button" className={styles.themeToggle} onClick={() => setPreviewTheme(nextTheme)} aria-label={`Switch preview to ${nextTheme} mode`} title={`Switch preview to ${nextTheme} mode`}><ThemeIcon size={16} aria-hidden="true" /></button>}
        </div>
        <div className={styles.panels}>
          {views.map((view) => {
            const Panel = workspacePanels[view];
            return (
              <div key={view} data-panel={view} id={`${id}-${view}-panel`} className={styles.panel} role="tabpanel" aria-labelledby={`${id}-${view}-tab`} aria-describedby={story && view === active ? `${id}-guide` : undefined} inert={view !== active} tabIndex={view === active ? 0 : -1}>
                {story && view !== "content-hub" ? (
                  <StoryPanel key={props.playing && view === active ? replay : "still"} view={view} playing={props.playing && view === active} overlayHost={view === active ? overlayHost : null} />
                ) : <div className={styles.panelContent}>
                  <div className={styles.panelHeading}>
                    <h2>{view === "overview" && <span>Northline Studio <i>/</i> </span>}{modules[view].label}</h2>
                    {view === "overview" && <div className={styles.reportTools} aria-label="Report period: last 30 days"><span>7d</span><strong>30d</strong><span>90d</span></div>}
                    <a className={styles.detailsLink} href={modules[view].href} aria-label={`Feature details for ${modules[view].label}`}>Feature details <ArrowUpRight size={13} aria-hidden="true" /></a>
                  </div>
                  <Panel story={false} />
                </div>}
              </div>
            );
          })}
        </div>
      </div>
      {story && (
        <>
          <div className={styles.storyOverlays} ref={setOverlayHost} />
          <VirtueStoryGuide view={chapters[props.chapter]} playing={props.playing} />
          <span id={`${id}-guide`} className="sr-only">Virtue: {storyGuides[chapters[props.chapter]]}</span>
        </>
      )}
    </figure>
  );
}
