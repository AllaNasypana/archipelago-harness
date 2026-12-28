import type { ReactElement } from 'react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { PROGRESS_TONES, WEEKLY_ATTENTION_TITLE_ID } from '../../constants';
import type { ProgressRow } from '../../types';
import { ProgressDot } from './progress-dot';
import { ProgressTrack } from './progress-track';

type ProgressTableProps = { rows: ProgressRow[] };

/**
 * The Goal progress view: a row per reviewed Goal, and the legend of the dots. Below 640 px the
 * parts leave their table display, so that the track stands under the name and the Change; the
 * roles keep the table semantics.
 */
export function ProgressTable({ rows }: ProgressTableProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.weeklyAttention;
  const { columns } = messages.goals.details.history;

  return (
    <div className="flex flex-col gap-3">
      <table
        role="table"
        aria-labelledby={WEEKLY_ATTENTION_TITLE_ID}
        className="data-table relative block sm:table sm:table-fixed"
      >
        <thead role="rowgroup" className="relative block sm:table-header-group">
          <tr
            role="row"
            className="sr-only text-xs text-muted-foreground sm:not-sr-only sm:table-row"
          >
            <th role="columnheader" scope="col" className="text-left font-normal sm:w-36 lg:w-62">
              {messages.contributions.list.columns.goal}
            </th>
            <th role="columnheader" scope="col" className="text-center font-normal">
              {columns.progress}
            </th>
            <th role="columnheader" scope="col" className="text-right font-normal sm:w-24">
              {columns.change}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block sm:table-row-group">
          {rows.map((row) => (
            <tr
              key={row.key}
              role="row"
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 sm:table-row"
            >
              <th
                role="rowheader"
                scope="row"
                className="col-start-1 row-start-1 py-2 text-left align-top font-normal sm:pr-2"
              >
                <span className="block truncate">{row.name}</span>
                {row.project && (
                  <span className="data-table-meta block truncate">{row.project}</span>
                )}
              </th>
              <td role="cell" className="relative col-span-2 row-start-2 py-1.5 align-top">
                <span className="sr-only">{row.progressText}</span>
                <ProgressTrack row={row} />
              </td>
              <td
                role="cell"
                className={cn(
                  'col-start-2 row-start-1 py-2 text-right align-top font-medium whitespace-nowrap tabular-nums',
                  PROGRESS_TONES[row.direction],
                )}
              >
                {row.changeText}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(['start', 'end'] as const).map((part) => (
          <span key={part} className="flex items-center gap-1.5">
            <svg aria-hidden="true" className="size-3">
              <ProgressDot part={part} cx="50%" cy="50%" />
            </svg>
            <span>{text[part]}</span>
          </span>
        ))}
      </p>
    </div>
  );
}
