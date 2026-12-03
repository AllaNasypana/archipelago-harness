import type { ReactNode } from 'react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';

export type GoalTableFrameProps = {
  columns: Record<'name' | 'project' | 'priority' | 'status' | 'progress' | 'actions', string>;
  busy?: boolean;
  children: ReactNode;
};

/** The card, table and header row shared by the Goals table and its loading fallback. */
export function GoalTableFrame({ columns, busy, children }: GoalTableFrameProps) {
  return (
    <div className="card data-table-card" aria-busy={busy || undefined}>
      <table aria-labelledby={PAGE_TITLE_ID} className="data-table">
        <thead>
          <tr className="data-table-head">
            <th scope="col" className="px-4">
              {columns.name}
            </th>
            <th scope="col" className="hidden w-48 px-4 xl:table-cell">
              {columns.project}
            </th>
            <th scope="col" className="w-20 px-2 sm:w-24 sm:px-4">
              {columns.priority}
            </th>
            <th scope="col" className="hidden w-32 px-4 lg:table-cell">
              {columns.status}
            </th>
            <th scope="col" className="hidden w-24 px-4 sm:table-cell lg:w-36">
              {columns.progress}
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
