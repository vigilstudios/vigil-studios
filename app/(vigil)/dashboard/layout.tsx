import {getWorkspaceBrand,fallbackBrand} from "@/lib/vigil/brand/service";
import {getOverviewPalette} from "@/lib/vigil/queries/overview-palette";
import { contentSites } from "@/lib/vigil/content/service";
import { createClient } from "@/lib/supabase/server";
import { isWebsiteLive, showWebsitePreview } from "@/lib/vigil/presenters";
import { AccountBlock } from "@/components/vigil/AccountBlock";
import { AppShell } from "@/components/vigil/AppShell";
import { LiveDashboardSync } from "@/components/vigil/LiveDashboardSync";
import { OrgSwitcher } from "@/components/vigil/OrgSwitcher";
import type { NavGroup, WorkspaceBrand } from "@/components/vigil/nav";
import { getOrgContext, requireViewer } from "@/lib/vigil/auth/session";
import { FEATURES, resolveEntitlements } from "@/lib/vigil/entitlements";
import {
  getOnboardingProject,
  needsOnboarding,
} from "@/lib/vigil/queries/onboarding";
import {
  getOrgDomains,
  getOrgProjects,
  getOrgSubscription,
  getOrgWebsites,
  listMyInvitations,
} from "@/lib/vigil/queries/dashboard";
import { PendingInvitations } from "@/components/vigil/PendingInvitations";
import { getCustomerProjectReviews } from "@/lib/vigil/queries/reviews";
import {
  FloatingAttentionCenter,
  type AttentionItem,
} from "@/components/vigil/FloatingAttentionCenter";
import { getCustomerExpressPreviewReview } from "@/lib/vigil/queries/dashboard";
import { getUnreadNotifications } from "@/lib/vigil/queries/dashboard";
import { customerDomainNeedsAttention } from "@/lib/vigil/attention";
import { getWebsiteIcon } from "@/lib/vigil/queries/website-icon";
import { reviewRoundDefinition } from "@/lib/vigil/project-reviews";
import { prospectNavigation } from "@/lib/vigil/auth/prospect-nav";
import { workspaceCatalogAccess } from "@/lib/vigil/products/workspace";

/**
 * Client dashboard chrome. Requires a signed-in user; pages decide whether
 * they also need an organization (most do, via requireOrgContext).
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await requireViewer("/dashboard");
  const [ctx, invitations] = await Promise.all([
    getOrgContext(),
    listMyInvitations(),
  ]);

  let groups: NavGroup[] = prospectNavigation;
  let workspaceBrand: WorkspaceBrand | undefined;
  let floatingItems: AttentionItem[] = [];
  if (ctx) {
    const [ent, onboarding, projects, websites, domains, subscription] =
      await Promise.all([
        resolveEntitlements(ctx.organization.id),
        getOnboardingProject(ctx.organization.id),
        getOrgProjects(ctx.organization.id),
        getOrgWebsites(ctx.organization.id),
        getOrgDomains(ctx.organization.id),
        getOrgSubscription(ctx.organization.id),
      ]);
    const client = await createClient();
    const liveSite = websites.find(isWebsiteLive);
    const [contentWebsites, iconUrl, productsAccess] = await Promise.all([
      contentSites(client, ctx.organization.id),
      liveSite
        ? getWebsiteIcon(client, ctx.organization.id, liveSite)
        : Promise.resolve(null),
      workspaceCatalogAccess(ctx.organization.id),
    ]);
    const [brand, accent] = await Promise.all([getWorkspaceBrand(client,ctx.organization.id), liveSite ? getOverviewPalette(client,ctx.organization.id,liveSite.id) : Promise.resolve(null)]);
    workspaceBrand = { name: liveSite?.name ?? ctx.organization.name, iconUrl:brand?.logo_url??iconUrl, theme:brand??{...fallbackBrand,primary_color:accent??fallbackBrand.primary_color} };
    const contentAccess = contentWebsites.some((site) => site.access),
      contentLaunchLocked =
        !contentAccess && contentWebsites.some((site) => site.eligible);
    // Build reviews belong to the Professional project, independently of the
    // ongoing Requests entitlement. Keep the nav quiet until the project is
    // in a state where a customer can reasonably expect a review surface.
    const professionalProject = projects.find(
      (project) =>
        project.kind === "professional" &&
        !["closed", "cancelled"].includes(project.status),
    );
    const projectReviews = professionalProject
      ? await getCustomerProjectReviews(professionalProject.id)
      : null;
    const expressWebsite = websites.find(
      (site) =>
        projects.find((project) => project.id === site.project_id)?.kind ===
        "express",
    );
    const [expressReview, notifications] = await Promise.all([
      expressWebsite
        ? getCustomerExpressPreviewReview(expressWebsite.id)
        : Promise.resolve(null),
      getUnreadNotifications(viewer.user.id, ctx.organization.id),
    ]);
    const reviewRelevant =
      !websites.some(
        (site) =>
          site.project_id === professionalProject?.id && isWebsiteLive(site),
      ) &&
      Boolean(
        projectReviews?.rounds.some((round) => round.status !== "pending") ||
        projects.some(
          (project) =>
            project.kind === "professional" && project.status === "review",
        ),
      );
    const onboardingNeedsAttention = needsOnboarding(onboarding?.project);
    const expressReviewNeedsAttention =
      expressReview?.status === "awaiting_feedback";
    const websiteNeedsAttention =
      websites.some((site) => ["error", "suspended"].includes(site.status)) ||
      expressReviewNeedsAttention;
    const awaitingRound = reviewRelevant
      ? (projectReviews?.rounds.find(
          (round) => round.status === "awaiting_feedback",
        ) ?? null)
      : null;
    const reviewNeedsAttention = Boolean(awaitingRound);
    const awaitingLabel = awaitingRound
      ? (reviewRoundDefinition(awaitingRound.number)?.label ?? "Design review")
      : null;
    const domainNeedsAttention = customerDomainNeedsAttention(
      domains,
      websites,
    );
    const subscriptionNeedsAttention = Boolean(
      subscription &&
      ["past_due", "unpaid", "incomplete"].includes(subscription.status),
    );
    const anythingNeedsAttention =
      onboardingNeedsAttention ||
      websiteNeedsAttention ||
      reviewNeedsAttention ||
      domainNeedsAttention ||
      subscriptionNeedsAttention;
    const derived: AttentionItem[] = [
      ...(onboardingNeedsAttention
        ? [
            {
              key: "onboarding",
              title: "Finish setting up",
              body: "Complete and send your project details so the team can begin.",
              href: "/dashboard/onboarding",
            },
          ]
        : []),
      ...(expressReviewNeedsAttention
        ? [
            {
              key: "express-review",
              title: "Your website preview is ready",
              body: "Approve the preview or send your included request for changes.",
              href: "/dashboard/website",
            },
          ]
        : []),
      ...(reviewNeedsAttention && professionalProject
        ? [
            {
              key: "professional-review",
              title: `${awaitingLabel} is ready for review`,
              body: "Open the preview, then approve it or send one consolidated round of changes.",
              href: `/dashboard/review?project=${professionalProject.id}`,
            },
          ]
        : []),
      ...(domainNeedsAttention
        ? [
            {
              key: "domain",
              title: "Your domain needs attention",
              body: "Check the DNS instructions and current connection status.",
              href: "/dashboard/domain",
            },
          ]
        : []),
      ...(subscriptionNeedsAttention
        ? [
            {
              key: "billing",
              title: "Your subscription needs attention",
              body: "Open billing to review the current payment status.",
              href: "/dashboard/billing",
            },
          ]
        : []),
    ];
    // A notification and a derived reminder for the same page are one item
    // (the review notification carries ?project=, the reminder does not).
    const pathOf = (href: string) => href.split(/[?#]/)[0];
    floatingItems = [
      ...derived,
      ...notifications
        .filter(
          (notification) =>
            !derived.some(
              (item) =>
                pathOf(item.href) === pathOf(notification.href || "/dashboard"),
            ),
        )
        .map((notification) => ({
          key: `notification:${notification.id}`,
          notificationId: notification.id,
          title: notification.title,
          body: notification.body || "Open this update for details.",
          href: notification.href || "/dashboard",
        })),
    ];
    groups = [
      {
        items: [
          ...(onboardingNeedsAttention
            ? [
                {
                  href: "/dashboard/onboarding",
                  label: "Getting set up",
                  icon: "virtue" as const,
                  attention: true,
                },
              ]
            : []),
          {
            href: "/dashboard",
            label: "Overview",
            icon: "overview",
            exact: true,
            activePaths: ["/dashboard/analytics"],
            attention: anythingNeedsAttention,
          },
        ],
      },
      {
        id: "website",
        label: "Website",
        collapsible: true,
        items: [
          ...(showWebsitePreview(websites)
            ? [
                {
                  href: "/dashboard/website",
                  label: "Website Preview",
                  icon: "website" as const,
                  attention: websiteNeedsAttention,
                },
              ]
            : []),
          {
            href: "/dashboard/content",
            label: "Content Hub",
            icon: "blog",
            premium: true,
            locked: !contentAccess && !contentLaunchLocked,
            launchLocked: contentLaunchLocked,
          },
          { href: "/dashboard/files", label: "Files", icon: "files" },
          {
            href: "/dashboard/requests",
            label: "Requests",
            icon: "requests",
            premium: true,
            locked: !ent.enabled(FEATURES.requests),
          },
          {
            href: "/dashboard/domain",
            label: "Domain",
            icon: "domain",
            attention: domainNeedsAttention,
          },
          {
            href: "/dashboard/billing",
            label: "Subscription",
            icon: "billing",
            attention: subscriptionNeedsAttention,
          },
          ...(reviewRelevant
            ? [
                {
                  href: "/dashboard/review",
                  label: "Design review",
                  icon: "review" as const,
                  attention: reviewNeedsAttention,
                },
              ]
            : []),
        ],
      },
      {
        id: "grow",
        label: "Grow",
        collapsible: true,
        items: [
          { href: "/dashboard/leads", label: "Lead Hub", icon: "leads" },
          ...(process.env.VIGIL_BOOKINGS_ENABLED === "true"
            ? [
                {
                  href: "/dashboard/bookings",
                  label: "Bookings",
                  icon: "bookings" as const,
                  premium: true,
                  locked: !ent.enabled(FEATURES.bookings),
                },
              ]
            : []),
          { href: "/dashboard/products", label: "Products", icon: "products" as const, premium: true,
            locked: !productsAccess.catalog && !ctx.staffRole },
          {
            href: "/dashboard/insights",
            label: "Insights",
            icon: "insights",
            locked: true,
            disabled: true,
            badge: "Soon",
          },
          {
            href: "/dashboard/virtue",
            label: "Virtue",
            icon: "virtue",
            locked: true,
            disabled: true,
            badge: "Soon",
          },
        ],
      },
      {
        items: [
          { href: "/dashboard/purchases", label: "Purchases", icon: "billing" },
          { href: "/dashboard/settings", label: "Settings", icon: "settings" },
        ],
      },
    ];
  }

  const organizations = viewer.memberships.map((m) => ({
    id: m.organization.id,
    name: m.organization.name,
  }));
  if (ctx?.isImpersonating)
    organizations.unshift({
      id: ctx.organization.id,
      name: ctx.organization.name,
    });

  return (
    <AppShell
      groups={groups}
      workspaceBrand={workspaceBrand}
      homeHref="/dashboard"
      footerItem={{ href: "/dashboard/report-a-bug", label: "Report a bug", icon: "bug" }}
      workspace={
        ctx ? (
          <OrgSwitcher
            organizations={organizations}
            activeId={ctx.organization.id}
            staffView={ctx.isImpersonating}
          />
        ) : (
          <span className="text-[13px] font-semibold">Vigil</span>
        )
      }
      account={
        <AccountBlock
          name={viewer.profile.full_name}
          email={viewer.profile.email}
          crossLink={
            viewer.staffRole ? { href: "/admin", label: "Admin" } : null
          }
        />
      }
    >
      <LiveDashboardSync
        scope={
          ctx
            ? {
                kind: "organization",
                organizationId: ctx.organization.id,
                userId: viewer.user.id,
              }
            : { kind: "viewer", userId: viewer.user.id }
        }
      />
      <PendingInvitations invitations={invitations} />
      {children}
      {ctx ? (
        <FloatingAttentionCenter portal="customer" items={floatingItems} />
      ) : null}
    </AppShell>
  );
}
