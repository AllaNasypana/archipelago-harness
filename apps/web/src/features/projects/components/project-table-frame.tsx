import type { ReactNode } from 'react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';

export type ProjectTableFrameProps = {
  columns: Record<'name' | 'priority' | 'goals' | 'actions', string>;
  busy?: boolean;
  children: ReactNode;
};

/** The card, table and header row shared by the Projects table and its loading fallback. */
export function ProjectTableFrame({ columns, busy, children }: ProjectTableFrameProps) {
  return (
    <div className="card data-table-card" aria-busy={busy || undefined}>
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
