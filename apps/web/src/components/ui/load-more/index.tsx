'use client';

import { RefreshCw } from 'lucide-react';
import { useI18n } from '@/features/i18n';
import type { LoadMoreState } from '@/types/load-more';
import { Button } from '@/components/ui/button';

/** Load More under a table; on a failure one line above it and the button repeats the request. */
export function LoadMore({
  state,
  onActivate,
  failed,
}: {
  state: LoadMoreState;
  onActivate: () => void;
  /** The list's own failure line (`<list>.loadMore.failed`). */
  failed: string;
}) {
  const { messages } = useI18n();
  const { loadMore } = messages.common;
  const isFailed = state === 'failed';
  const isActive = state === 'idle' || isFailed;

  return (
    <div className="mt-4 flex flex-col items-center gap-2">
      {isFailed ? (
        <p role="alert" className="text-sm text-destructive">
          {failed}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        keepFocus
        isLoading={state === 'pending'}
        disabled={state === 'blocked'}
        className="w-full sm:w-auto"
        onClick={isActive ? onActivate : undefined}
      >
        {isFailed ? (
          <>
            <RefreshCw aria-hidden="true" className="size-4" />
            {loadMore.retry}
          </>
        ) : (
          loadMore.label
        )}
      </Button>
    </div>
  );
}
