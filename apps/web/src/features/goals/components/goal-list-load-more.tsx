'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import type { GoalListLoadMoreState } from '../types';

/** Load More under the table; on a failure one line above it and the button repeats the request. */
export function GoalListLoadMore({
  state,
  onActivate,
}: {
  state: GoalListLoadMoreState;
  onActivate: () => void;
}) {
  const { messages } = useI18n();
  const { loadMore } = messages.goals.list;
  const isFailed = state === 'failed';

  return (
    <div className="mt-4 flex flex-col items-center gap-2">
      {isFailed ? (
        <p role="alert" className="text-sm text-destructive">
          {loadMore.failed}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        keepFocus
        isLoading={state === 'pending'}
        disabled={state === 'blocked'}
        className="w-full sm:w-auto"
        onClick={onActivate}
      >
        {isFailed ? (
          <>
            <RefreshCw aria-hidden="true" className="size-4" />
            {messages.goals.details.loadError.retry}
          </>
        ) : (
          loadMore.label
        )}
      </Button>
    </div>
  );
}
