import type { Today } from '@/lib/api/get-today';
import type { ContributionFilters, ContributionRange } from '../types';
import { isDateRangeOrdered } from './is-date-range-ordered';

/** The range the line names: the URL dates, else the api's week; `null` for a reversed pair. */
export function contributionRange(
  { from, to }: ContributionFilters,
  { weekStart, weekEnd }: Today,
): ContributionRange | null {
  if (!isDateRangeOrdered({ from, to })) return null;
  if (from !== undefined && to !== undefined) return { kind: 'between', from, to };
  if (from !== undefined) return { kind: 'from', from };
  if (to !== undefined) return { kind: 'upTo', to };
  return { kind: 'week', from: weekStart, to: weekEnd };
}
