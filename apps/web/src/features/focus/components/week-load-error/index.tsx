'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { WEEK_FOCUS_KINDS } from '../../constants';
import { useWeekFocus } from '../../hooks/use-week-focus';

/** The week could not be read: the card says so and Try again reads the page again (AC-7). */
export function WeekLoadError() {
  const { messages } = useI18n();
  const text = messages.focus.page.loadError;
  const { retry, isPending } = useRetryLoad();
  const root = useWeekFocus<HTMLDivElement>(WEEK_FOCUS_KINDS, useSearchParams().get('week') ?? '');

  return (
    <div ref={root}>
      <StateBlock
        inline
        icon={CircleAlert}
        tone="bg-muted text-destructive"
        title={text.title}
        text={text.text}
        action={
          <Button type="button" variant="outline" isLoading={isPending} onClick={retry}>
            <RefreshCw aria-hidden="true" className="size-4" />
            {text.retry}
          </Button>
        }
      />
    </div>
  );
}
