-- Security fix S1 (M0-8s; amended after the independent review of 2026-12-07,
-- findings S1-01..S1-04). Standalone release: it depends only on objects from
-- migrations 0001-0077 and is versioned before 20261206000078 so it can ship
-- to production on its own. Rollback: docs/vigil-final/rollback/20261205235900_down.sql
-- (contained; it never reopens anonymous execution).
--
-- What was wrong
--   * Seven public wrappers never revoked the default PUBLIC execute, so the
--     `anon` API role could call them (S1-01, S1-02).
--   * vigil.log_audit_event and vigil.notify_review_staff treated a request
--     with no user, or with no JWT claims at all, as the server, and were
--     executable by PUBLIC (S1-03).
--   * A member could notify staff about someone else's response, retry after
--     reading, and race duplicate notices; trusted links were checked on raw
--     bytes only (S1-04).
--
-- What this does
--   1. Trust comes from the database role that is actually executing the
--      request (the role PostgREST switched into, or the login role of an
--      internal session), never from JWT claims or their absence:
--      vigil.request_principal(). Server principals: service_role, postgres,
--      supabase_admin.
--   2. log_audit_event: the server names its actor and the actor kind is
--      derived from records (a supplied kind must agree); staff are bound to
--      their session; customers write only through audit triggers, for their
--      own organization; everyone else is refused with 42501.
--   3. notify_review_staff: a customer may only announce their own recorded
--      response on the round's current submission, in the round's own
--      organization; the text and link are derived; one notice per response
--      and staff recipient, enforced by a unique index (atomic under
--      concurrency, and independent of read state). Trusted links must be
--      plain first-party /admin or /dashboard paths.
--   4. The inner writers are executable by service_role only. The public
--      audit and notification wrappers become SECURITY DEFINER (trust is still
--      read from the caller's role, which a definer call does not change) and
--      are executable by authenticated and service_role. The five server-only
--      wrappers (archive/restore/purge customer, claim_jobs, rate_limit) are
--      executable by service_role only: the application calls them with the
--      service key alone (verified on origin/main and this branch).

-- 1. Who is executing the request ------------------------------------------
create or replace function vigil.request_principal()
returns text
language sql
stable
set search_path = ''
as $$
  -- `role` is the role a session switched into (PostgREST: anon,
  -- authenticated, service_role); 'none' when it never switched. A SECURITY
  -- DEFINER call changes current_user but not this setting, so it names the
  -- original caller. Setting it requires membership of that role.
  select coalesce(nullif(current_setting('role', true), 'none'), session_user::text)
$$;
revoke all on function vigil.request_principal() from public, anon, authenticated;
grant execute on function vigil.request_principal() to service_role;

create or replace function vigil.is_server_principal()
returns boolean
language sql
stable
set search_path = ''
as $$
  select vigil.request_principal() in ('service_role', 'postgres', 'supabase_admin')
$$;
revoke all on function vigil.is_server_principal() from public, anon, authenticated;
grant execute on function vigil.is_server_principal() to service_role;

-- 2. Audit writer ------------------------------------------------------------
CREATE OR REPLACE FUNCTION vigil.log_audit_event(p_action text, p_entity_type text, p_entity_id uuid, p_org uuid DEFAULT NULL::uuid, p_before jsonb DEFAULT NULL::jsonb, p_after jsonb DEFAULT NULL::jsonb, p_metadata jsonb DEFAULT '{}'::jsonb, p_actor_kind public.actor_kind DEFAULT NULL::public.actor_kind, p_actor_user_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_principal text := vigil.request_principal();
  v_server    boolean := vigil.is_server_principal();
  v_session   uuid := (select auth.uid());
  v_actor     uuid;
  v_kind      public.actor_kind;
  v_id        bigint;
begin
  if v_session is null then
    -- No signed-in user: only a server principal may write, whatever the
    -- claims say (or do not say).
    if not v_server then
      raise exception 'audit events are recorded by the server' using errcode = '42501';
    end if;
    v_actor := p_actor_user_id;
    if v_actor is null then
      v_kind := coalesce(p_actor_kind, 'system'::public.actor_kind);
      if v_kind not in ('system'::public.actor_kind, 'provider'::public.actor_kind) then
        raise exception 'an audit actor of kind % needs a user', v_kind using errcode = '22023';
      end if;
    else
      v_kind := case when exists (select 1 from public.staff_members s where s.user_id = v_actor)
                     then 'staff'::public.actor_kind else 'user'::public.actor_kind end;
      if p_actor_kind is not null and p_actor_kind <> v_kind then
        raise exception 'audit actor kind % does not match the named actor', p_actor_kind using errcode = '22023';
      end if;
    end if;
  else
    -- A signed-in user acts only as themself, through a role that can carry
    -- a user (authenticated) or an internal server session.
    if v_principal <> 'authenticated' and not v_server then
      raise exception 'audit events are recorded by the server' using errcode = '42501';
    end if;
    if p_actor_user_id is not null and p_actor_user_id <> v_session then
      raise exception 'audit actor must be the signed-in user' using errcode = '42501';
    end if;
    if vigil.is_staff() then
      v_actor := v_session;
      v_kind := 'staff'::public.actor_kind;
    else
      -- A customer session produces audit rows only through the triggers
      -- that describe an allowed action, for an organization it belongs to.
      if pg_trigger_depth() = 0 then
        raise exception 'audit events are recorded by the server' using errcode = '42501';
      end if;
      if p_org is null or not vigil.is_org_member(p_org) then
        raise exception 'not a member of organization %', p_org using errcode = '42501';
      end if;
      v_actor := v_session;
      v_kind := 'user'::public.actor_kind;
    end if;
    if p_actor_kind is not null and p_actor_kind <> v_kind then
      raise exception 'audit actor kind % does not match the signed-in user', p_actor_kind using errcode = '22023';
    end if;
  end if;

  insert into public.audit_events
    (organization_id, actor_kind, actor_user_id, action, entity_type, entity_id, before, after, metadata)
  values
    (p_org, v_kind, v_actor, p_action, p_entity_type, p_entity_id, p_before, p_after, coalesce(p_metadata, '{}'::jsonb))
  returning id into v_id;

  return v_id;
end;
$function$;

-- 3. Staff review notifications ---------------------------------------------
alter table public.notifications add column if not exists dedupe_key text;
create unique index if not exists notifications_user_dedupe_key
  on public.notifications (user_id, dedupe_key) where dedupe_key is not null;

CREATE OR REPLACE FUNCTION vigil.notify_review_staff(p_round uuid, p_title text, p_body text, p_href text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_principal text := vigil.request_principal();
  v_session uuid := (select auth.uid());
  v_server boolean := vigil.is_server_principal() and v_session is null;
  v_staff boolean := v_session is not null
                     and (v_principal = 'authenticated' or vigil.is_server_principal())
                     and vigil.is_staff();
  v_round public.project_review_rounds%rowtype;
  v_kind public.project_kind;
  v_website uuid;
  v_response public.project_review_responses%rowtype;
  v_title text;
  v_body text;
  v_href text;
begin
  if not (v_server or v_staff or (v_session is not null and v_principal = 'authenticated')) then
    raise exception 'not allowed to notify this review team' using errcode = '42501';
  end if;

  select * into v_round from public.project_review_rounds where id = p_round;
  if v_round.id is null then
    raise exception 'not allowed to notify this review team' using errcode = '42501';
  end if;

  select kind into v_kind from public.projects where id = v_round.project_id;
  select id into v_website from public.websites where project_id = v_round.project_id limit 1;

  if v_server or v_staff then
    v_title := left(p_title, 200);
    v_body := nullif(left(p_body, 2000), '');
    -- Links stay inside Vigil: a plain /admin or /dashboard path made of
    -- path-safe characters (no scheme, host, percent-encoding, dots,
    -- backslashes, query or fragment), whoever the trusted caller is.
    v_href := case
      when p_href is not null and char_length(p_href) <= 500
           and p_href ~ '^/(admin|dashboard)(/[A-Za-z0-9_-]+)*$' then p_href
    end;
    -- Serialize trusted notices for one round so the unread check below is
    -- not raced by a concurrent caller.
    perform pg_advisory_xact_lock(hashtextextended('vigil.notify_review_staff:' || v_round.id::text, 0));
    insert into public.notifications (user_id, organization_id, kind, title, body, href)
    select s.user_id, v_round.organization_id, 'project_review.response', v_title, v_body, v_href
    from public.staff_members s
    where not exists (
      select 1 from public.notifications n
      where n.user_id = s.user_id
        and n.kind = 'project_review.response'
        and n.read_at is null
        and n.title = v_title
        and n.href is not distinct from v_href
    );
    return;
  end if;

  -- A customer may only announce their own response, recorded on the round's
  -- current submission, in an organization they belong to.
  if not vigil.is_org_member(v_round.organization_id) then
    raise exception 'not allowed to notify this review team' using errcode = '42501';
  end if;
  select r.* into v_response
  from public.project_review_responses r
  where r.round_id = v_round.id
    and r.submission_id = v_round.current_submission_id
    and r.organization_id = v_round.organization_id
    and r.project_id = v_round.project_id
    and r.responded_by = v_session;
  if v_response.id is null then
    raise exception 'no review response to notify about' using errcode = '23514';
  end if;

  v_title := case
    when v_kind = 'express' then 'Express preview'
    when v_round.phase = 'design_direction' then 'Design direction'
    else 'Full-site review'
  end || case when v_response.kind = 'approved' then ': approved' else ': changes requested' end;
  v_body := case when v_response.kind = 'approved' then 'The customer approved the current version.' else 'The customer submitted consolidated changes.' end;
  v_href := case
    when v_kind = 'express' and v_website is not null then '/admin/websites/' || v_website::text
    else '/admin/reviews/' || v_round.project_id::text
  end;

  -- One notice per response and staff member, read or not, atomic under
  -- concurrent retries.
  insert into public.notifications (user_id, organization_id, kind, title, body, href, dedupe_key)
  select s.user_id, v_round.organization_id, 'project_review.response', v_title, v_body, v_href,
         'project_review_response:' || v_response.id::text
  from public.staff_members s
  on conflict (user_id, dedupe_key) where dedupe_key is not null do nothing;
end;
$function$;

-- 4. Privileges ----------------------------------------------------------------
-- Inner writers: the server only. Definer callers (audit triggers, staff RPCs)
-- run as the owner and keep working.
revoke all on function vigil.log_audit_event(text, text, uuid, uuid, jsonb, jsonb, jsonb, public.actor_kind, uuid) from public, anon, authenticated;
grant execute on function vigil.log_audit_event(text, text, uuid, uuid, jsonb, jsonb, jsonb, public.actor_kind, uuid) to service_role;
revoke all on function vigil.notify_review_staff(uuid, text, text, text) from public, anon, authenticated;
grant execute on function vigil.notify_review_staff(uuid, text, text, text) to service_role;

-- Public wrappers that signed-in users reach. SECURITY DEFINER lets them call
-- the closed inner writers; the inner writers still read the caller's role.
alter function public.log_audit_event(text, text, uuid, uuid, jsonb, jsonb, jsonb, uuid) security definer;
alter function public.log_audit_event(text, text, uuid, uuid, jsonb, jsonb, jsonb, uuid) set search_path = '';
revoke all on function public.log_audit_event(text, text, uuid, uuid, jsonb, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.log_audit_event(text, text, uuid, uuid, jsonb, jsonb, jsonb, uuid) to authenticated, service_role;
alter function public.notify_review_staff(uuid, text, text, text) security definer;
alter function public.notify_review_staff(uuid, text, text, text) set search_path = '';
revoke all on function public.notify_review_staff(uuid, text, text, text) from public, anon;
grant execute on function public.notify_review_staff(uuid, text, text, text) to authenticated, service_role;

-- Server-only wrappers.
revoke all on function public.archive_customer(uuid, uuid) from public, anon, authenticated;
grant execute on function public.archive_customer(uuid, uuid) to service_role;
revoke all on function public.restore_customer(uuid, uuid) from public, anon, authenticated;
grant execute on function public.restore_customer(uuid, uuid) to service_role;
revoke all on function public.purge_customer(uuid, jsonb, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.purge_customer(uuid, jsonb, jsonb, uuid) to service_role;
revoke all on function public.claim_jobs(text, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_jobs(text, integer, integer) to service_role;
revoke all on function public.rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit(text, integer, integer) to service_role;
