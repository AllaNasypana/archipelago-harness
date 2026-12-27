import type { ReactElement } from 'react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { CELL_COLORS, WEEKLY_ATTENTION_TITLE_ID } from '../../constants';
import type { GoalTable } from '../../types';
import { SeriesDot } from './series-dot';

type GoalGridProps = { table: GoalTable };

/**
 * The By goal view: Goals by days, and the scale of the cells. Below 640 px the parts leave their
 * table display, so that a name stands above its cells; the roles keep the table semantics.
 */
export function GoalGrid({ table }: GoalGridProps): ReactElement {
  const { messages } = useI18n();

  return (
    <div className="flex flex-col gap-3">
      <table
        role="table"
        aria-labelledby={WEEKLY_ATTENTION_TITLE_ID}
        className="data-table flex flex-col gap-3 sm:table sm:table-fixed sm:border-separate sm:border-spacing-1"
      >
        <thead role="rowgroup" className="block sm:table-header-group">
          <tr
            role="row"
            className="relative grid grid-cols-7 gap-1 text-xs text-muted-foreground sm:table-row"
          >
            <th
              role="columnheader"
              scope="col"
              className="sr-only text-left font-normal sm:not-sr-only"
            >
              {messages.contributions.list.columns.goal}
            </th>
            {table.columns.map((column) => (
              <th
                key={column.date}
                role="columnheader"
                scope="col"
                className="relative text-center font-normal sm:w-11"
              >
                <span aria-hidden="true">{column.weekday}</span>
                <span className="sr-only">{column.title}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="flex flex-col gap-3 sm:table-row-group">
          {table.rows.map((row) => (
            <tr key={row.key} role="row" className="grid grid-cols-7 gap-1 sm:table-row">
              <th role="rowheader" scope="row" className="col-span-7 text-left font-normal sm:pr-2">
                <span className="flex items-baseline gap-2">
                  <SeriesDot series={row.position} />
                  <span className="min-w-0 wrap-anywhere">{row.label}</span>
                </span>
              </th>
              {row.cells.map((cell, day) => (
                <td key={table.columns[day]?.date} role="cell" className="relative">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-9 items-center justify-center rounded-md text-xs font-medium tracking-tighter whitespace-nowrap tabular-nums sm:text-sm sm:tracking-normal',
                      CELL_COLORS[cell.step],
                    )}
                  >
                    {cell.text}
                  </span>
                  <span className="sr-only">{cell.name}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="flex flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">{table.smallest}</span>
        <span aria-hidden="true" className="flex gap-0.5">
          {CELL_COLORS.map((colors) => (
            <span key={colors} className={cn('size-4 rounded-sm', colors)} />
          ))}
        </span>
        <span className="tabular-nums">{table.largest}</span>
      </p>
    </div>
  );
}
