import { ArrowRight } from 'lucide-react';
import { FinalizedBadge } from '@/components/ui/finalized-badge';
import {
  formatDateTime,
  formatPercent,
  formatSignedPercent,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { ProgressEvent } from '../../types';
import { GoalProgressHistoryTableFrame } from './goal-progress-history-table-frame';

/** The Events of a Goal, newest first as given: Date and time, Progress, Change and Note. */
export function GoalProgressHistoryTable({
  events,
  locale,
}: {
  events: ProgressEvent[];
  locale: Locale;
}) {
  const { history } = getMessages(locale).goals.details;

  return (
    <GoalProgressHistoryTableFrame columns={history.columns}>
      {events.map(
        ({ id, previousProgress, newProgress, note, occurredAt, timeZone, finalized }) => {
          const change = formatSignedPercent(locale, newProgress - previousProgress);
          return (
            <tr key={id} className="group data-table-row align-top">
              <th scope="row" tabIndex={-1} className="focus-ring px-4 py-3 text-left font-normal">
                <time dateTime={occurredAt} className="numeric">
                  {formatDateTime(locale, occurredAt, timeZone)}
                </time>
                {note ? <p className="data-table-meta lg:hidden">{note}</p> : null}
                {finalized ? (
                  <div className="data-table-tags mt-1.5">
                    <FinalizedBadge />
                  </div>
                ) : null}
              </th>
              <td className="numeric py-3 pr-4 text-right whitespace-nowrap sm:pl-4 sm:text-left">
                <span className="inline-flex items-center gap-1.5">
                  <span className="sr-only">{history.from}</span>
                  <span className="text-muted-foreground group-hover:text-foreground">
                    {formatPercent(locale, previousProgress)}
                  </span>
                  <ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
                  <span className="sr-only">{history.to}</span>
                  <span className="font-medium">{formatPercent(locale, newProgress)}</span>
                </span>
                <p className="data-table-meta sm:hidden">
                  <span className="sr-only">{history.changeLabel}</span> {change}
                </p>
              </td>
              <td className="numeric hidden px-4 py-3 whitespace-nowrap sm:table-cell">{change}</td>
              <td className="hidden px-4 py-3 lg:table-cell">
                {note ? (
                  <span className="wrap-anywhere">{note}</span>
                ) : (
                  <span aria-hidden="true" className="text-muted-foreground">
                    —
                  </span>
                )}
              </td>
            </tr>
          );
        },
      )}
    </GoalProgressHistoryTableFrame>
  );
}
