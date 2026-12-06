import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  Building2,
  ChevronRight,
  CircleUserRound,
  Mail,
  Palette,
  ShieldCheck,
  UserRound,
  UserRoundPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AccountNameForm } from "@/components/vigil/AccountSettings";
import { PasswordForm } from "@/components/vigil/PasswordForm";
import { WorkspaceBrandForm } from "@/components/vigil/WorkspaceBrandForm";
import { PageHeader } from "@/components/vigil/ui";
import { createClient } from "@/lib/supabase/server";
import { hasPassword } from "@/lib/vigil/auth/password";
import { getOrgContext, requireViewer, type OrgContext } from "@/lib/vigil/auth/session";
import { fallbackBrand, getWorkspaceBrand } from "@/lib/vigil/brand/service";
import { formatDate, titleCase } from "@/lib/vigil/format";
import { isWebsiteLive } from "@/lib/vigil/presenters";
import { getOrgInvites, getOrgMembers, getOrgWebsites } from "@/lib/vigil/queries/dashboard";
import { getOverviewPalette } from "@/lib/vigil/queries/overview-palette";
import { getWebsiteIcon } from "@/lib/vigil/queries/website-icon";
import { InviteActions, InviteForm, MemberActions } from "./MembersClient";
import { ProfileForm } from "./ProfileForm";
import styles from "./settings.module.css";

export const metadata: Metadata = { title: "Settings" };

const settingsSections = [
  { id: "business", title: "Business", icon: Building2, href: "/dashboard/settings" },
  { id: "branding", title: "Branding", icon: Palette, href: "/dashboard/settings?section=branding" },
  { id: "team", title: "Team", icon: Users, href: "/dashboard/settings?section=team" },
  { id: "account", title: "Account", icon: CircleUserRound, href: "/dashboard/settings?section=account" },
] as const;

function SettingsPanel({ id, title, description, icon: Icon, children }: {
  id: string;
  title: string;
  description?: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel} aria-labelledby={id}>
      <header className={styles.panelHeader}>
        <span className={styles.panelIcon}><Icon aria-hidden="true" size={19} /></span>
        <div>
          <h2 id={id}>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
      </header>
      <div className={styles.panelBody}>{children}</div>
    </section>
  );
}

function AccountSettings({ email, name, passwordSet }: { email: string; name: string | null; passwordSet: boolean }) {
  return (
    <>
      <SettingsPanel id="account-profile" title="Your profile" icon={UserRound}>
        <dl className={styles.accountEmail}>
          <div>
            <dt><Mail aria-hidden="true" size={15} /> Sign-in email</dt>
            <dd>{email}</dd>
          </div>
        </dl>
        <AccountNameForm name={name} />
      </SettingsPanel>
      <SettingsPanel
        id="account-security"
        title="Password"
        icon={ShieldCheck}
        description={passwordSet
          ? "Update your password. One-time email links are still available."
          : "Set a password for your Vigil account."}
      >
        <PasswordForm hasPassword={passwordSet} />
      </SettingsPanel>
    </>
  );
}

async function BrandingSettings({ ctx, canManage }: { ctx: OrgContext; canManage: boolean }) {
  const client = await createClient();
  const [brand, sites] = await Promise.all([
    getWorkspaceBrand(client, ctx.organization.id),
    getOrgWebsites(ctx.organization.id),
  ]);
  const liveSite = sites.find(isWebsiteLive);
  const [accent, logo] = liveSite
    ? await Promise.all([
      getOverviewPalette(client, ctx.organization.id, liveSite.id),
      getWebsiteIcon(client, ctx.organization.id, liveSite),
    ])
    : [null, null];
  const resetBrand = { ...fallbackBrand, primary_color: accent ?? fallbackBrand.primary_color, logo_url: logo };
  const initial = brand ?? resetBrand;
  return (
    <SettingsPanel
      id="workspace-branding"
      title="Workspace branding"
      icon={Palette}
      description="Set shared colors and a logo. Each teammate chooses their own light or dark mode."
    >
      <WorkspaceBrandForm
        key={ctx.organization.id + JSON.stringify(initial)}
        initial={initial}
        resetBrand={resetBrand}
        canManage={canManage}
      />
    </SettingsPanel>
  );
}

async function TeamSettings({ ctx, canManage }: { ctx: OrgContext; canManage: boolean }) {
  const isOwner = ctx.role === "owner" || ctx.isImpersonating;
  const [members, invites] = await Promise.all([
    getOrgMembers(ctx.organization.id),
    canManage ? getOrgInvites(ctx.organization.id) : Promise.resolve([]),
  ]);
  return (
    <>
      <SettingsPanel id="team-members" title="Team members" icon={Users}>
        {members.length ? (
          <ul className={styles.people}>
            {members.map(member => {
              const self = member.user_id === ctx.user.id;
              const name = member.profile?.full_name?.trim();
              const email = member.profile?.email;
              return (
                <li key={member.user_id} className={styles.person}>
                  <span className={styles.avatar}><UserRound aria-hidden="true" size={16} /></span>
                  <div className={styles.identity}>
                    <div className={styles.personName}>{name || email || "Team member"}{self ? <span>You</span> : null}</div>
                    {name && email ? <p>{email}</p> : null}
                  </div>
                  <div className={styles.personMeta}>
                    <span className={styles.role}>{titleCase(member.role)}</span>
                    <span>Joined {formatDate(member.created_at)}</span>
                  </div>
                  <div className={styles.personAction}>
                    <MemberActions userId={member.user_id} isSelf={self} canRemove={isOwner} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <p className={styles.secondaryText}>No team members to display.</p>}
      </SettingsPanel>
      {canManage ? (
        <SettingsPanel id="team-invite" title="Invite a teammate" icon={UserRoundPlus}>
          <InviteForm canInviteOwner={isOwner} />
          {invites.length ? (
            <div className={styles.pending}>
              <h3>Pending invitations</h3>
              <ul className={styles.people}>
                {invites.map(invite => (
                  <li key={invite.id} className={styles.invite}>
                    <div className={styles.identity}>
                      <div className={styles.personName}>{invite.email}</div>
                      <p>{titleCase(invite.role)} · Expires {formatDate(invite.expires_at)}</p>
                    </div>
                    <InviteActions inviteId={invite.id} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </SettingsPanel>
      ) : null}
    </>
  );
}

export default async function SettingsPage({ searchParams }: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  const [viewer, ctx, { section: requested }] = await Promise.all([
    requireViewer("/dashboard/settings"),
    getOrgContext(),
    searchParams,
  ]);

  if (!ctx) {
    return (
      <div className={styles.settings}>
        <PageHeader title="Account settings" />
        <div className={styles.accountLayout}>
          <AccountSettings email={viewer.profile.email} name={viewer.profile.full_name} passwordSet={hasPassword(viewer.user)} />
        </div>
      </div>
    );
  }

  const selected = settingsSections.find(section => section.id === requested) ?? settingsSections[0];
  const canManage = ctx.role === "owner" || ctx.role === "manager" || ctx.isImpersonating;
  let content: ReactNode;
  switch (selected.id) {
    case "branding":
      content = <BrandingSettings ctx={ctx} canManage={canManage} />;
      break;
    case "team":
      content = <TeamSettings ctx={ctx} canManage={canManage} />;
      break;
    case "account":
      content = <AccountSettings email={ctx.profile.email} name={ctx.profile.full_name} passwordSet={hasPassword(ctx.user)} />;
      break;
    case "business":
      content = (
        <SettingsPanel
          id="business-profile"
          title="Business profile"
          icon={Building2}
          description="Manage your business name, contact details, and time zone."
        >
          <ProfileForm organization={ctx.organization} readOnly={!canManage} />
        </SettingsPanel>
      );
  }

  return (
    <div className={styles.settings}>
      <PageHeader title="Settings" description={ctx.organization.name} />
      <div className={styles.layout}>
        <nav aria-label="Settings sections" className={styles.navigation}>
          {settingsSections.map(({ id, title, icon: Icon, href }) => (
            <Link key={id} href={href} prefetch={false} aria-current={id === selected.id ? "page" : undefined}>
              <Icon className={styles.navIcon} aria-hidden="true" size={18} />
              <span>{title}</span>
              <ChevronRight className={styles.navChevron} aria-hidden="true" size={14} />
            </Link>
          ))}
        </nav>
        <div className={styles.content}>{content}</div>
      </div>
    </div>
  );
}
