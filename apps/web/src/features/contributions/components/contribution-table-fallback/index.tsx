'use client';

import { useI18n } from '@/features/i18n';
import { ContributionTableFrame } from '../contribution-table-frame';

const ROW_WIDTHS = ['w-3/4 sm:w-48', 'w-full sm:w-64', 'w-1/2 sm:w-40'];

export function ContributionTableFallback() {
  const { messages } = useI18n();

  return (
    <>
      <ContributionTableFrame columns={messages.contributions.list.columns} busy>
        {ROW_WIDTHS.map((width) => (
          <tr key={width} className="data-table-skeleton-row">
            <td className="hidden px-4 py-4 sm:table-cell">
              <span className="skeleton h-4 w-20" />
            </td>
            <td className="px-4 py-4">
              <span className={`skeleton h-4 ${width}`} />
              <span className="skeleton mt-2 h-3 w-24 sm:hidden" />
            </td>
            <td className="hidden px-4 py-4 lg:table-cell">
              <span className="skeleton h-4 w-24" />
            </td>
            <td className="hidden px-4 py-4 sm:table-cell">
              <span className="skeleton h-4 w-16" />
            </td>
            <td className="hidden px-4 py-4 xl:table-cell">
              <span className="skeleton h-4 w-40" />
            </td>
            <td className="px-4 py-4" />
          </tr>
        ))}
      </ContributionTableFrame>
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </>
  );
}
