import type { ContributionPage, ContributionRow } from '@/lib/api/list-contributions';
import type { PagedList } from '@/types/paged-list';

export type ContributionListItem = ContributionRow;
export type ContributionListPage = ContributionPage;
export type ContributionListPageOutcome =
  { kind: 'page'; page: ContributionListPage } | { kind: 'session_ended' } | { kind: 'failed' };
export type UseContributionList = Omit<PagedList<ContributionListItem>, 'items'> & {
  contributions: ContributionListItem[];
};
