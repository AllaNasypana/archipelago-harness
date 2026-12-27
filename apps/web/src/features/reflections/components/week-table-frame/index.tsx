'use client';

import type { ReactNode } from 'react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { useI18n } from '@/features/i18n';

/** The card, table and header row shared by the week table and its loading fallback. */
export function WeekTableFrame({ busy, children }: { busy?: boolean; children: ReactNode }) {
  const { messages } = useI18n();
  const { columns } = messages.reflections.overview;

  return (
    <div className="card data-table-card" aria-busy={busy || undefined}>
      <table aria-labelledby={PAGE_TITLE_ID} className="data-table">
        <thead>
          <tr className="data-table-head">
            <th scope="col" className="px-4 md:px-2 lg:px-4">
              {columns.week}
            </th>
            <th scope="col" className="hidden px-4 sm:table-cell md:px-2 lg:w-48 lg:px-4">
              {columns.status}
            </th>
            <th scope="col" className="hidden px-4 md:table-cell md:px-2 lg:w-56 lg:px-4">
              {columns.finalized}
            </th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
