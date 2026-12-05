import { z } from 'zod';
import {businessDate,addDays,dayStart} from '../bookings/calendar';
import { leadStatuses } from '../contact/contract';

export type LeadFilters = { q: string; status: string; source: string; page: number; period?: 'all'|'today'|'7d'|'30d'; product?: string; collection?: string; view: 'inbox' | 'unread' | 'settings' };
export function readLeadFilters(input: Record<string, unknown>): LeadFilters {
  const text = (key: string) => typeof input[key] === 'string' ? input[key] as string : '';
  const status = text('status'), source = text('source');
  return {
    period: ['today','7d','30d'].includes(text('period')) ? text('period') as LeadFilters['period'] : 'all',
    product: z.uuid().safeParse(text('product')).data ?? '',
    collection: z.uuid().safeParse(text('collection')).data ?? '',
    q: text('q').trim().slice(0, 200),
    status: leadStatuses.includes(status as typeof leadStatuses[number]) ? status : '',
    source: /^[a-z][a-z0-9-]{0,79}$/.test(source) ? source : '',
    page: Math.min(10_000, Math.max(1, Number.parseInt(text('page'), 10) || 1)),
    view: text('view') === 'unread' ? 'unread' : text('view') === 'settings' ? 'settings' : 'inbox',
  };
}
export function leadHubHref(filters: Partial<LeadFilters> = {}) {
  const params = new URLSearchParams();
  for (const key of ['q', 'status', 'source', 'product', 'collection'] as const) if (filters[key]) params.set(key, filters[key]!);
  if (filters.period && filters.period !== 'all') params.set('period',filters.period);
  if (filters.view && filters.view !== 'inbox') params.set('view', filters.view);
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));
  return `/dashboard/leads${params.size ? `?${params}` : ''}`;
}
export function leadBackHref(value: unknown) {
  if (typeof value !== 'string') return leadHubHref();
  try {
    const url = new URL(value, 'https://internal.invalid');
    if (url.origin !== 'https://internal.invalid' || url.pathname !== '/dashboard/leads') return leadHubHref();
    return leadHubHref(readLeadFilters(Object.fromEntries(url.searchParams)));
  } catch { return leadHubHref(); }
}
export const hasLeadFilters = (filters: LeadFilters) => Boolean(filters.q || filters.status || filters.source || filters.product || filters.period && filters.period !== 'all');
export const contactInitials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] || '').join('').toUpperCase() || 'WV';
export const sourceLabel = (source: string | null | undefined) => (source || 'website inquiry').split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

export function leadPeriodStart(period:LeadFilters["period"],zone="UTC",now=Date.now()){if(!period||period==="all")return null;const today=businessDate(now,zone);return dayStart(addDays(today,period==="7d"?-6:period==="30d"?-29:0),zone);}
