/**
 * Navigation model shared by the server layouts (which decide what appears)
 * and the client frame (which renders it). Icons are named, not imported, so
 * server components can describe the nav without shipping component
 * references across the RSC boundary.
 */
export type NavIcon =
  | "overview"
  | "website"
  | "domain"
  | "billing"
  | "requests"
  | "review"
  | "blog"
  | "files"
  | "products"
  | "bookings"
  | "leads"
  | "insights"
  | "virtue"
  | "settings"
  | "bug"
  | "customers"
  | "websites"
  | "domains"
  | "subscriptions"
  | "jobs"
  | "audit"
  | "plans";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  exact?: boolean;
  /** Exact child routes represented by this navigation item. */
  activePaths?: string[];
  /** Internal workspaces that require a desktop viewport. */
  desktopOnly?: boolean;
  /** Rendered dimmed with a premium crown; the page explains why. */
  locked?: boolean;
  launchLocked?: boolean;
  /** Coming-soon destination: visible with a lock, without a navigation target. */
  disabled?: boolean;
  disabledReason?: string;
  /** Paid feature indicator, independent of current access. */
  premium?: boolean;
  /** Small trailing tag such as "Soon". */
  badge?: string;
  /** Unresolved work exists in this section. */
  attention?: boolean;
};

export type NavGroup = {
  id?: string;
  label?: string;
  collapsible?: boolean;
  items: NavItem[];
};

export type WorkspaceBrand = { name: string; iconUrl: string | null; theme?: import("@/lib/vigil/brand/theme").BrandTheme };

export const SIDEBAR_COOKIE = "vigil-sidebar";
