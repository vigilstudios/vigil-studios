import "server-only";
import { bookingWorkspaceSites } from "../bookings/workspace";
import {
  calendarRange,
  businessDate,
  validDate,
  type CalendarMode,
} from "../bookings/calendar";
import { createClient } from "@/lib/supabase/server";
import { requireOrgContext } from "../auth/session";
import { appointmentColumns } from "../bookings/data";
import { parseBrief } from "../onboarding/brief";
export async function getBookings(
  websiteId?: string,
  view = "upcoming",
  page = 1,
  lead?: string,
  options?: { mode: CalendarMode; date?: string; appointment?: string; resource?: string },
) {
  const asOf = Date.now();
  const ctx = await requireOrgContext("/dashboard/bookings"),
    client = await createClient();
  const { data: sites, error } = await client
    .from("websites")
    .select("id,name,project_id,status")
    .eq("organization_id", ctx.organization.id)
    .order("created_at");
  if (error) throw error;
  if (!sites?.length || process.env.VIGIL_BOOKINGS_ENABLED !== "true")
    return {
      asOf,
      ctx,
      sites: sites ?? [],
      site: undefined,
      enabled: false as const,
      notRequested: false,
    };
  const visibleSites = await bookingWorkspaceSites(
    client,
    ctx.organization.id,
    sites,
  );
  const site = websiteId
    ? visibleSites.find((s) => s.id === websiteId)
    : visibleSites[0];
  if (!site)
    return {
      asOf,
      ctx,
      sites: visibleSites,
      site,
      enabled: false as const,
      notRequested: true,
    };
  const [settings, resources] = await Promise.all([
    client.from("booking_settings").select("*")
      .eq("website_id", site.id).eq("organization_id", ctx.organization.id).maybeSingle(),
    client.from("booking_resources").select("*")
      .eq("website_id", site.id).eq("organization_id", ctx.organization.id).order("created_at"),
  ]);
  if (settings.error) throw settings.error;
  if (resources.error) throw resources.error;
  const resource = options?.resource;
  const resourceUnavailable = Boolean(resource && !resources.data?.some((r) => r.id === resource));
  const mode = options?.mode ?? "week",
    date =
      options?.date && validDate(options.date)
        ? options.date
        : businessDate(asOf, settings.data?.time_zone ?? "UTC");
  const range =
    view === "upcoming"
      ? calendarRange(mode, date, settings.data?.time_zone ?? "UTC")
      : null;
  let agenda = client
    .from("appointments")
    .select(appointmentColumns, { count: "exact" })
    .eq("organization_id", ctx.organization.id)
    .eq("website_id", site.id);
  if (view === "requests")
    agenda = agenda.or(
      `and(status.eq.requested,request_expires_at.gt.${new Date().toISOString()}),and(status.eq.confirmed,requested_start_at.not.is.null)`,
    );
  else if (range)
    agenda = agenda
      .in("status", ["requested", "confirmed", "completed", "no_show"])
      .lt("starts_at", range.end)
      .gt("ends_at", range.start)
      .or(
        `status.neq.requested,request_expires_at.gt.${new Date(asOf).toISOString()}`,
      );
  else if (view === "history")
    agenda = agenda.or(
      `status.in.(declined,cancelled,completed,no_show,expired),ends_at.lt.${new Date(asOf).toISOString()},and(status.eq.requested,request_expires_at.lte.${new Date(asOf).toISOString()})`,
    );
  if (lead) agenda = agenda.eq("lead_id", lead);
  if (resource) agenda = agenda.eq("resource_id", resource);
  let blockQuery = client.from("booking_blocks").select("*")
    .eq("website_id", site.id).eq("organization_id", ctx.organization.id)
    .gte("ends_at", range?.start ?? new Date(asOf).toISOString())
    .lt("starts_at", range?.end ?? "2100-01-01T00:00:00Z");
  if (resource) blockQuery = blockQuery.eq("resource_id", resource);
  const [services, blocks, appointments, eligible, project] =
    await Promise.all([
      client
        .from("booking_services")
        .select("*")
        .eq("website_id", site.id)
        .eq("organization_id", ctx.organization.id)
        .order("created_at"),
      blockQuery.order("starts_at").limit(500),
      agenda
        .order("starts_at", { ascending: view !== "history" })
        .order("id")
        .range(range ? 0 : (page - 1) * 25, range ? 499 : page * 25 - 1),
      client.rpc("booking_eligible", { p_website: site.id }),
      site.project_id
        ? client
            .from("projects")
            .select("brief")
            .eq("id", site.project_id)
            .eq("organization_id", ctx.organization.id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);
  for (const result of [
    settings,
    resources,
    services,
    blocks,
    appointments,
    eligible,
    project,
  ])
    if (result.error) throw result.error;
  const selected =
    appointments.data?.find((a) => a.id === options?.appointment)?.id ??
    appointments.data?.[0]?.id;
  const events = appointments.data?.length
    ? await client
        .from("appointment_events")
        .select("id,appointment_id,kind,created_at")
        .eq("organization_id", ctx.organization.id)
        .in(
          "appointment_id",
          range ? [selected!] : appointments.data.map((a) => a.id),
        )
        .order("id")
        .limit(1000)
    : { data: [], error: null };
  if (events.error) throw events.error;
  const selectedResource = resources.data?.find(row => row.id === resource);
  const availability = range && eligible.data && selectedResource?.active && selectedResource.kind !== "table"
    ? await client.rpc("booking_resource_availability", { p_website: site.id, p_resource: selectedResource.id, p_day: date })
    : null;
  return {
    availability: availability?.data ?? [],
    availabilityUnavailable: Boolean(availability?.error),
    selectedResource,
    calendar: range ? { mode, date, selected: selected ?? null } : null,
    resourceUnavailable,
    asOf,
    events: events.data ?? [],
    ctx,
    sites: visibleSites,
    site,
    enabled: true as const,
    settings: settings.data,
    resources: resources.data ?? [],
    services: services.data ?? [],
    blocks: blocks.data ?? [],
    appointments: appointments.data ?? [],
    count: appointments.count ?? 0,
    page,
    eligible: eligible.data === true,
    bookingNeeds: parseBrief(project.data?.brief).basics?.booking,
  };
}
