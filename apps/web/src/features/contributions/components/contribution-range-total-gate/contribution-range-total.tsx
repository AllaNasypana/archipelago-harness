'use client';

import type { ReactElement } from 'react';
import { useI18n } from '@/features/i18n';
import type { Today } from '@/lib/api/get-today';
import { cn } from '@/lib/utils/cn';
import { useContributionRangeTotal } from '../../hooks/use-contribution-range-total';

/** The range the list shows and the total time of every Contribution that matches the filters. */
export function ContributionRangeTotal({ week }: { week: Today }): ReactElement | null {
  const { messages } = useI18n();
  const { range: text } = messages.contributions.list;
  const { range, isThisWeek, total } = useContributionRangeTotal(week);
  if (range === null) return null;

  return (
    <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
      <span>
        {isThisWeek && <span className="font-medium">{text.thisWeek} · </span>}
        <span className="text-muted-foreground">{range}</span>
      </span>
      {total.kind === 'unavailable' && (
        <span className="text-muted-foreground">{text.totalUnavailable}</span>
      )}
      {total.kind === 'value' && (
        <span className="text-muted-foreground" aria-busy={total.isBusy || undefined}>
          {text.total}{' '}
          <span
            className={cn(
              'numeric font-medium',
              total.isBusy ? 'text-muted-foreground' : 'text-foreground',
            )}
          >
            {total.text}
          </span>
        </span>
      )}
    </p>
  );
}
