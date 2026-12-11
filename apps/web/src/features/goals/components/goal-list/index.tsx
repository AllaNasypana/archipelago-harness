'use client';

import { LoadMore } from '@/components/ui/load-more';
import { useI18n, type Locale } from '@/features/i18n';
import { useGoalList } from '../../hooks/use-goal-list';
import { GoalListError } from '../goal-list-error';
import { GoalTable } from '../goal-table';
import { GoalTableFallback } from '../goal-table-fallback';

/**
 * The rows of the Goals List with Load More; the empty block belongs to the page's slot (D-03-43).
 */
export function GoalList({ locale }: { locale: Locale }) {
  const { messages } = useI18n();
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
      {loadMore ? <LoadMore {...loadMore} failed={messages.goals.list.loadMore.failed} /> : null}
    </div>
  );
}
