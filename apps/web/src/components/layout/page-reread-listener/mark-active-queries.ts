import type { Query, QueryClient } from '@tanstack/react-query';
import { getRereadSnapshot, markPending } from '@/lib/utils/page-reread-store';

export type Phase = 'idle' | 'due' | 'running';

/** The query's last settle was a background failure it still shows as kept data (AC-5). */
function isKeptData(query: Query): boolean {
  const { dataUpdatedAt, errorUpdateCount } = query.state;
  const mark = getRereadSnapshot().marks.get(query.queryHash);
  return (
    mark?.phase === 'settled' &&
    mark.dataUpdatedAt === dataUpdatedAt &&
    mark.errorUpdateCount === errorUpdateCount
  );
}

/** The query's data is shown as good: loaded, or kept after a background failure (AC-5). */
function showsGoodData(query: Query): boolean {
  if (query.state.status === 'success') return true;
  return query.state.status === 'error' && isKeptData(query);
}

/** A query the page re-read may refetch: all but one with `meta.pageReread: false`. */
export function isPageRereadQuery(query: Query): boolean {
  return query.meta?.pageReread !== false;
}

/** Marks every active query that shows good data and is not fetching, before the invalidation. */
export function markActiveQueries(queryClient: QueryClient): void {
  if (queryClient.isMutating() > 0) return;
  for (const query of queryClient.getQueryCache().findAll({ type: 'active' })) {
    if (!isPageRereadQuery(query)) continue;
    if (query.state.fetchStatus !== 'idle' || !showsGoodData(query)) continue;
    const { dataUpdatedAt, errorUpdateCount } = query.state;
    markPending(query.queryHash, { dataUpdatedAt, errorUpdateCount }, isKeptData(query));
  }
}
