'use client';

import { CircleAlert, History, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { LoadMore } from '@/components/ui/load-more';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { PROGRESS_HISTORY_TITLE_ID } from '../../constants';
import { useGoalProgressHistory } from '../../hooks/use-goal-progress-history';
import { GoalProgressHistorySkeleton } from './goal-progress-history-skeleton';
import { GoalProgressHistoryTable } from './goal-progress-history-table';

/** The Progress History card of Goal Details: its own read, so a failure leaves the page usable. */
export function GoalProgressHistory({
  goalId,
  emptyAction,
}: {
  goalId: string;
  emptyAction?: ReactNode;
}) {
  const { locale, messages } = useI18n();
  const { history } = messages.goals.details;
  const { view, events, loadMore, retry, rootRef, countText } = useGoalProgressHistory(goalId);

  return (
    <section aria-labelledby={PROGRESS_HISTORY_TITLE_ID} className="card section-card">
      <div className="split-row">
        <h2 id={PROGRESS_HISTORY_TITLE_ID} className="section-title">
          {history.title}
        </h2>
        {countText === null ? null : (
          <p role="status" className="numeric text-sm text-muted-foreground">
            {countText}
          </p>
        )}
      </div>
      {view === 'loading' ? <GoalProgressHistorySkeleton /> : null}
      {view === 'error' ? (
        <StateBlock
          inline
          icon={CircleAlert}
          tone="bg-muted text-destructive"
          title={history.loadError.title}
          text={history.loadError.text}
          action={
            <Button
              type="button"
              variant="outline"
              isLoading={retry.isPending}
              onClick={retry.onRetry}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              {history.loadError.retry}
            </Button>
          }
        />
      ) : null}
      {view === 'none' ? (
        <StateBlock
          inline
          icon={History}
          tone="bg-muted text-muted-foreground"
          title={history.empty.title}
          text={history.empty.text}
          action={emptyAction}
        />
      ) : null}
      {view === 'rows' ? (
        <div ref={rootRef}>
          <GoalProgressHistoryTable events={events} locale={locale} />
          {loadMore ? <LoadMore {...loadMore} failed={history.loadMore.failed} /> : null}
        </div>
      ) : null}
    </section>
  );
}
