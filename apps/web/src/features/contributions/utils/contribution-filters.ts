import type { Locale } from '@/features/i18n';
import type { Today } from '@/lib/api/get-today';
import type { ContributionDateField, ContributionFilters } from '../types';
import { isDateRangeOrdered } from './is-date-range-ordered';

const KEYS = ['from', 'to', 'projectId', 'goalId'] as const;

/** The present filters as query parameters, in a fixed order. */
export function contributionFilterParams(filters: ContributionFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  return params;
}

/** `/<locale>/contributions` with the present filters in a fixed order. */
export function contributionListHref(locale: Locale, filters: ContributionFilters): string {
  const query = contributionFilterParams(filters).toString();
  return `/${locale}/contributions${query ? `?${query}` : ''}`;
}

export function hasContributionFilters(filters: ContributionFilters): boolean {
  return KEYS.some((key) => filters[key] !== undefined);
}

/** What the date fields show: the URL date, else the week bound; a lone URL date leaves the other empty. */
export function shownDates(
  { from, to }: ContributionFilters,
  { weekStart, weekEnd }: Today,
): { from: string; to: string } {
  if (from === undefined && to === undefined) return { from: weekStart, to: weekEnd };
  return { from: from ?? '', to: to ?? '' };
}

/**
 * The filters after a date pick: both shown dates are written, except that a lone date stays lone
 * (D-04-04, C1); rejected when the order breaks against what the other field shows (D-04-02).
 */
export function filtersAfterDatePick(
  filters: ContributionFilters,
  week: Today,
  field: ContributionDateField,
  value: string,
): { ok: true; filters: ContributionFilters } | { ok: false } {
  const shown = shownDates(filters, week);
  const other = field === 'from' ? 'to' : 'from';
  const keepsOtherAbsent = filters[other] === undefined && filters[field] !== undefined;
  const otherValue = keepsOtherAbsent ? undefined : shown[other] || undefined;
  const next = { ...filters, [field]: value, [other]: otherValue };
  if (!isDateRangeOrdered(next)) return { ok: false };
  return { ok: true, filters: next };
}

/** The filters after a Project choice: a Goal that is not one of its Goals is dropped (C3.4); `''` keeps it. */
export function filtersAfterProjectChoice(
  filters: ContributionFilters,
  projectId: string,
  goalIdsOfProject: string[],
): ContributionFilters {
  const { goalId } = filters;
  const keepsGoal = projectId === '' || (goalId !== undefined && goalIdsOfProject.includes(goalId));
  return { ...filters, projectId: projectId || undefined, goalId: keepsGoal ? goalId : undefined };
}
