import type { ContributionPage } from '@/lib/api/list-contributions';
import type { ContributionListItem } from '../types';

/** What Goal Details shows of a page: its whole rows, in the page's order, without the cursor. */
export function toLatestContributions({ items }: ContributionPage): ContributionListItem[] {
  return items;
}
