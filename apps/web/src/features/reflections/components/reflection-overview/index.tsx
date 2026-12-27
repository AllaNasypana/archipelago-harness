'use client';

import { Info } from 'lucide-react';
import { LoadMore } from '@/components/ui/load-more';
import { useI18n } from '@/features/i18n';
import { usePastWeeks } from '../../hooks/use-past-weeks';
import { ReflectionLoadError } from '../reflection-load-error';
import { WeekTableFallback } from '../week-table-fallback';
import { NoPastWeek } from './no-past-week';
import { WeekTable } from './week-table';

/** The past weeks of the signed-in user in the state their read is in. */
export function ReflectionOverview() {
  const { messages } = useI18n();
  const { overview } = messages.reflections;
  const { view, weeks, loadMore, retry, rootRef, firstWeekEnd } = usePastWeeks();

  return (
    <>
      {view === 'loading' ? <WeekTableFallback /> : null}
      {view === 'error' ? (
        <ReflectionLoadError title={overview.loadError.title} {...retry} />
      ) : null}
      {view === 'none' && firstWeekEnd !== null ? <NoPastWeek firstWeekEnd={firstWeekEnd} /> : null}
      {view === 'rows' ? (
        <>
          <p className="hint-line">
            <Info aria-hidden="true" className="line-icon" />
            {overview.anyOrder}
          </p>
          <div ref={rootRef}>
            <WeekTable weeks={weeks} />
            {loadMore ? <LoadMore {...loadMore} failed={overview.loadMore.failed} /> : null}
          </div>
        </>
      ) : null}
    </>
  );
}
