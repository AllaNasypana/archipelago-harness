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
    <div className="card overflow-hidden p-0" aria-busy={busy || undefined}>
      <table aria-labelledby={PAGE_TITLE_ID} className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted text-left text-xs text-muted-foreground">
            <th scope="col" className="px-4 py-2.5 font-medium">
              {columns.name}
            </th>
            <th scope="col" className="w-20 px-2 py-2.5 font-medium sm:w-24 sm:px-4">
              {columns.priority}
            </th>
            <th
              scope="col"
              className="hidden px-2 py-2.5 font-medium sm:table-cell sm:w-24 sm:px-4"
            >
              {columns.goals}
            </th>
            <th scope="col" className="w-14 px-2 py-2.5 text-right font-medium sm:w-24 sm:px-4">
              {columns.actions}
            </th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
