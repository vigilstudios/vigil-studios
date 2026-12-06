import Link from "next/link";
import type { ReactNode } from "react";
import { BookingLayoutPreview } from "./BookingLayoutPreview";
import { Crown, Lock, Image as ImageIcon, Package, Plus, Search } from "lucide-react";
import "./premium.css";
export type PremiumPreviewKind =
  "content" | "requests" | "insights" | "virtue" | "bookings" | "products";

const previewCopy = {
  content: { title: "Your content, in one place", action: "Add entry", search: "Find your stories, photos and work",
    tabs: ["Gallery", "Blog", "Portfolio", "Testimonials"] },
  requests: { title: "Website updates", action: "New request", search: "Find a request",
    tabs: ["All requests", "In progress", "Delivered"] },
  products: { title: "Product catalog", action: "Add product", search: "Search products",
    tabs: ["Vigil catalog", "Website publishing"] },
  insights: { title: "Website insights", action: "Get started", search: "Explore your workspace",
    tabs: ["Overview", "Activity", "Settings"] },
  virtue: { title: "Your business assistant", action: "Get started", search: "Explore your workspace",
    tabs: ["Overview", "Activity", "Settings"] },
};

/** The preview is illustration-only. Locked pages never fetch customer records to populate it. */
export function PremiumPreview({ kind }: { kind: PremiumPreviewKind }) {
  if (kind === "bookings") return <BookingLayoutPreview />;
  const copy = previewCopy[kind];
  return (
    <div className="premium-preview-layout">
      <div className="premium-preview-heading">
        <div>
          <p className="premium-preview-kicker">Workspace preview</p>
          <h2>{copy.title}</h2>
        </div>
        <span className="premium-preview-primary">
          <Plus size={14} />
          {copy.action}
        </span>
      </div>
      <div className="premium-preview-tabs">
        {copy.tabs.map((tab, i) => (
          <span key={tab} data-active={i === 0}>
            {tab}
          </span>
        ))}
      </div>
      <div className="premium-preview-search">
        <Search size={15} />
        <span>{copy.search}</span>
      </div>
      {kind === "products" ? (
        <div className="premium-preview-grid">
          {["Ceramic vessel", "Canvas tote", "Linen napkins", "Oak tray", "Glass tumbler", "Serving bowl"].map((title, i) => (
            <article key={title}>
              <div className={`premium-preview-art premium-preview-art-${i % 3}`}><Package size={25} /></div>
              <h3>{title}</h3>
              <div className="premium-preview-lines"><i /><i /></div>
            </article>
          ))}
        </div>
      ) : kind === "content" ? (
        <div className="premium-preview-grid">
          {[
            "Your latest story",
            "A moment worth saving",
            "A recent project",
            "Behind the scenes",
            "A brand collaboration",
            "Everyday details",
          ].map((title, i) => (
            <article key={title}>
              <div
                className={`premium-preview-art premium-preview-art-${i % 3}`}
              >
                <ImageIcon size={28} />
              </div>
              <h3>{title}</h3>
              <div className="premium-preview-lines">
                <i />
                <i />
              </div>
              <span className="premium-preview-manage">Manage entry</span>
            </article>
          ))}
        </div>
      ) : kind === "requests" ? (
        <div className="premium-preview-requests">
          <section>
            <h3>New request</h3>
            <span>What would you like to change?</span>
            <div className="premium-preview-field" />
            <span>Tell us a little more</span>
            <div className="premium-preview-field premium-preview-field-tall" />
            <div className="premium-preview-primary">Send request</div>
          </section>
          <section>
            <h3>Your requests</h3>
            {[
              "A content update",
              "A new page detail",
              "A design adjustment",
            ].map((title) => (
              <div className="premium-preview-request-row" key={title}>
                <strong>{title}</strong>
                <div className="premium-preview-lines">
                  <i />
                  <i />
                </div>
              </div>
            ))}
          </section>
        </div>
      ) : (
        <div className="premium-preview-grid">
          {[
            "An overview of your business",
            "Your recent activity",
            "Your next steps",
          ].map((title) => (
            <article key={title}>
              <h3>{title}</h3>
              <div className="premium-preview-lines">
                <i />
                <i />
                <i />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function PremiumWall({
  feature,
  title,
  description,
  planHint,
  note,
  previewKind = "content",
  mode = "paid",
  action,
}: {
  feature: string;
  title?: string;
  description: string;
  planHint: string;
  note?: string;
  previewKind?: PremiumPreviewKind;
  mode?: "paid" | "launch";
  action?: ReactNode;
}) {
  const id = `premium-${previewKind}`;
  return (
    <div className="premium-stage">
      <div className="premium-backdrop-preview" aria-hidden="true" inert>
        <PremiumPreview kind={previewKind} />
      </div>
      <div className="premium-veil" aria-hidden="true" />
      <div className="premium-overlay">
        <section
          className="premium-dialog"
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-description`}
        >
          <span className="premium-crown" aria-hidden="true">
            {mode === "launch" ? <Lock size={28} /> : <Crown size={28} />}
          </span>
          <p className="premium-eyebrow">{planHint}</p>
          <h2 id={`${id}-title`}>{title ?? `Unlock ${feature}`}</h2>
          <p id={`${id}-description`} className="premium-description">
            {description}
          </p>
          {action ??
            (mode === "launch" ? (
              <Link href="/dashboard" className="btn-primary premium-upgrade">
                View website status
              </Link>
            ) : (
              <Link
                href="/dashboard/billing"
                className="btn-primary premium-upgrade"
              >
                View upgrade options
              </Link>
            ))}
          {note ? <p className="premium-note">{note}</p> : null}
        </section>
      </div>
    </div>
  );
}
