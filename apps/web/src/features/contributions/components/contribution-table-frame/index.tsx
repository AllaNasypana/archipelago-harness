import type { ReactNode } from 'react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';

export type ContributionTableFrameProps = {
  columns: Record<'date' | 'goal' | 'project' | 'duration' | 'note' | 'actions', string>;
  busy?: boolean;
  children: ReactNode;
};

/** The card, table and header row shared by the Contributions table and its loading fallback. */
export function ContributionTableFrame({ columns, busy, children }: ContributionTableFrameProps) {
  return (
    <div className="card data-table-card" aria-busy={busy || undefined}>
      <table aria-labelledby={PAGE_TITLE_ID} className="data-table">
        <thead>
          <tr className="data-table-head">
            <th scope="col" className="hidden w-32 px-4 sm:table-cell">
              {columns.date}
            </th>
            <th scope="col" className="px-4">
              {columns.goal}
            </th>
            <th scope="col" className="hidden w-44 px-4 lg:table-cell">
              {columns.project}
            </th>
            <th scope="col" className="hidden w-28 px-4 sm:table-cell">
              {columns.duration}
            </th>
            <th scope="col" className="hidden w-64 px-4 xl:table-cell">
              {columns.note}
            </th>
            <th scope="col" className="w-24 px-2 text-right sm:px-4">
              {columns.actions}
            </th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
