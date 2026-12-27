import type { PagedList, PagedListPage } from '@/types/paged-list';

export type PastWeek = {
  weekStart: string;
  weekEnd: string;
  timeZone: string;
  status: 'pending' | 'finalized';
  finalizedAt: string | null;
};

export type PastWeekPage = PagedListPage<PastWeek> & { firstWeekEnd: string };

export type PastWeekPageOutcome =
  { kind: 'page'; page: PastWeekPage } | { kind: 'session_ended' } | { kind: 'failed' };

export type UsePastWeeks = Pick<PagedList<PastWeek>, 'view' | 'loadMore' | 'retry' | 'rootRef'> & {
  weeks: PastWeek[];
  firstWeekEnd: string | null;
};
