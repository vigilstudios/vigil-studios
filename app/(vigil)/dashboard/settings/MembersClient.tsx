"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { inviteMember, removeMember, revokeInvite, type InviteState } from "@/lib/vigil/actions/organization";
import { FormError, FormSuccess, inputClass, labelClass } from "@/components/vigil/ui";
import styles from "./settings.module.css";

export function InviteForm({ canInviteOwner }: { canInviteOwner: boolean }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteMember, null);
  const issues = state && !state.ok ? state.issues ?? {} : {};
  return (
    <form action={action} className={styles.inviteForm} noValidate>
      <div>
        <label htmlFor="invite-email" className={labelClass}>
          Email
        </label>
        <input id="invite-email" name="email" type="email" className={`${inputClass} min-h-10`} placeholder="teammate@yourbusiness.com" required disabled={pending} />
        {issues.email ? <p className="mt-1 text-xs text-[color:var(--status-bad)]">{issues.email[0]}</p> : null}
      </div>
      <div>
        <label htmlFor="invite-role" className={labelClass}>
          Role
        </label>
        <select id="invite-role" name="role" className={`${inputClass} min-h-10`} defaultValue="member" disabled={pending}>
          <option value="member">Member</option>
          <option value="manager">Manager</option>
          {canInviteOwner ? <option value="owner">Owner</option> : null}
        </select>
      </div>
      <button type="submit" className="btn-primary min-h-10 gap-2 whitespace-nowrap !px-4 !py-2 text-sm" disabled={pending}>
        <Send size={15} aria-hidden="true" />
        {pending ? "Inviting…" : "Send invite"}
      </button>
      <div className={styles.formFooter}>
        <FormError message={state && !state.ok ? state.error : null} />
        <FormSuccess message={state?.ok ? "Invitation recorded. They can sign in at /login with that email." : null} />
      </div>
    </form>
  );
}

export function MemberActions({ userId, isSelf, canRemove }: { userId: string; isSelf: boolean; canRemove: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!isSelf && !canRemove) return null;
  return (
    <div className="text-right">
      <button
        type="button"
        disabled={pending}
        className="text-xs text-[color:var(--text-secondary)] underline hover:text-[color:var(--status-bad)]"
        onClick={() => {
          if (!confirm(isSelf ? "Leave this organization?" : "Remove this person from the organization?")) return;
          startTransition(async () => {
            const res = await removeMember(userId);
            if (!res.ok) setError(res.error);
            else router.refresh();
          });
        }}
      >
        {isSelf ? "Leave" : "Remove"}
      </button>
      {error ? <p className="mt-1 text-xs text-[color:var(--status-bad)]">{error}</p> : null}
    </div>
  );
}

export function InviteActions({ inviteId }: { inviteId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="text-xs text-[color:var(--text-secondary)] underline hover:text-[color:var(--status-bad)]"
      onClick={() =>
        startTransition(async () => {
          await revokeInvite(inviteId);
          router.refresh();
        })
      }
    >
      Revoke
    </button>
  );
}
