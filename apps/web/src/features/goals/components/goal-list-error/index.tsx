'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useRetryLoad } from '@/hooks/use-retry-load';

/** `inline`: inside another card (the Goals section of Project Details). */
export function GoalListError({
  inline,
  retry: fromCaller,
}: {
  inline?: boolean;
  /** A caller that refetches its own query; the default re-reads the page. */
  retry?: { onRetry: () => void; isPending: boolean };
}) {
  const { messages } = useI18n();
  const { loadError } = messages.goals.details;
  const reload = useRetryLoad();
  const { onRetry, isPending } = fromCaller ?? {
    onRetry: reload.retry,
    isPending: reload.isPending,
  };

  return (
    <StateBlock
      inline={inline}
      icon={CircleAlert}
      tone="bg-muted text-destructive"
      title={messages.goals.list.loadError.title}
      text={loadError.text}
      action={
        <Button type="button" variant="outline" isLoading={isPending} onClick={onRetry}>
          <RefreshCw aria-hidden="true" className="size-4" />
          {loadError.retry}
        </Button>
      }
    />
  );
}
