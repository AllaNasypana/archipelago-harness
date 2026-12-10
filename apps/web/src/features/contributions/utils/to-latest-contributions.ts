import type { ContributionPage } from '@/lib/api/list-contributions';
import type { LatestContribution } from '../types';

/** What Goal Details shows of a page: Date, Duration and Note, in the page's order. */
export function toLatestContributions({ items }: ContributionPage): LatestContribution[] {
  return items.map(({ id, date, durationMinutes, note }) => ({ id, date, durationMinutes, note }));
}
