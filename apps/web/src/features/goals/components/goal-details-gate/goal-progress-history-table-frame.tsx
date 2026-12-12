import type { ReactNode } from 'react';
import { PROGRESS_HISTORY_TITLE_ID } from '../../constants';

export type GoalProgressHistoryTableFrameProps = {
  columns: Record<'dateTime' | 'progress' | 'change' | 'note', string>;
  /** The loading fallback hides its skeleton table from assistive technology. */
  ariaHidden?: boolean;
  children: ReactNode;
};

/** The table and header row shared by the Progress History table and its skeleton. */
export function GoalProgressHistoryTableFrame({
  columns,
  ariaHidden,
  children,
}: GoalProgressHistoryTableFrameProps) {
  return (
    <table
      aria-hidden={ariaHidden || undefined}
      aria-labelledby={PROGRESS_HISTORY_TITLE_ID}
      className="data-table"
    >
      <thead>
        <tr className="data-table-head">
          <th scope="col" className="px-4 sm:w-56">
            {columns.dateTime}
          </th>
          <th scope="col" className="w-28 pr-4 text-right sm:w-36 sm:pl-4 sm:text-left">
            {columns.progress}
          </th>
          <th scope="col" className="hidden w-24 px-4 sm:table-cell">
            {columns.change}
          </th>
          <th scope="col" className="hidden px-4 lg:table-cell">
            {columns.note}
          </th>
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}
