import type { ReactNode } from 'react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { cn } from '@/lib/utils/cn';

export type ProjectTableFrameProps = {
  columns: Record<'name' | 'priority' | 'goals' | 'actions', string>;
  busy?: boolean;
  /** The rows of the previous status, shown until the new ones arrive. */
  dimmed?: boolean;
  children: ReactNode;
};

/** The card, table and header row shared by the Projects table and its loading fallback. */
export function ProjectTableFrame({ columns, busy, dimmed, children }: ProjectTableFrameProps) {
  return (
    <div
      className={cn('card data-table-card', dimmed && 'opacity-60')}
      aria-busy={busy || dimmed || undefined}
    >
      <table aria-labelledby={PAGE_TITLE_ID} className="data-table">
        <thead>
          <tr className="data-table-head">
            <th scope="col" className="px-4">
              {columns.name}
            </th>
            <th scope="col" className="w-20 px-2 sm:w-24 sm:px-4">
              {columns.priority}
            </th>
            <th scope="col" className="hidden px-2 sm:table-cell sm:w-24 sm:px-4">
              {columns.goals}
            </th>
            <th scope="col" className="w-14 px-2 text-right sm:w-24 sm:px-4">
              {columns.actions}
            </th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
