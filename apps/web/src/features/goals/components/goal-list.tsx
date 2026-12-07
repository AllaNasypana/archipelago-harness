'use client';

import type { Locale } from '@/features/i18n';
import { useGoalList } from '../hooks/use-goal-list';
import { GoalListError } from './goal-list-error';
import { GoalListLoadMore } from './goal-list-load-more';
import { GoalTable } from './goal-table';
import { GoalTableFallback } from './goal-table-fallback';

/** The rows of the Goals List with Load More; the empty block belongs to the page's slot (D-03-43). */
export function GoalList({ locale }: { locale: Locale }) {
  const { view, goals, filters, isDimmed, loadMore, retry, rootRef } = useGoalList();

  if (view === 'loading') return <GoalTableFallback />;
  if (view === 'error') return <GoalListError retry={retry} />;
  if (view === 'none') return null;
  return (
    <div ref={rootRef}>
      <GoalTable
        locale={locale}
        goals={goals}
        filters={filters}
        showArchivedBadge={filters.view === 'all'}
        dimmed={isDimmed}
      />
      {loadMore ? <GoalListLoadMore {...loadMore} /> : null}
    </div>
  );
}
