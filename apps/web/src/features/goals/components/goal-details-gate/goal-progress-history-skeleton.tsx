'use client';

import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { GoalProgressHistoryTableFrame } from './goal-progress-history-table-frame';

const DATE_WIDTHS = ['w-24 sm:w-36', 'w-28 sm:w-40', 'w-20 sm:w-32'];

/** The history table while its first page loads: a hidden table of skeleton rows and a status. */
export function GoalProgressHistorySkeleton() {
  const { messages } = useI18n();
  const { columns } = messages.goals.details.history;

  return (
    <>
      <GoalProgressHistoryTableFrame columns={columns} ariaHidden>
        {DATE_WIDTHS.map((width) => (
          <tr key={width} className="data-table-skeleton-row">
            <td className="px-4 py-4">
              <span className={cn('skeleton h-4', width)} />
            </td>
            <td className="py-4 pr-4 sm:pl-4">
              <span className="skeleton ml-auto h-4 w-20 sm:ml-0" />
            </td>
            <td className="hidden px-4 py-4 sm:table-cell">
              <span className="skeleton h-4 w-10" />
            </td>
            <td className="hidden px-4 py-4 lg:table-cell">
              <span className="skeleton h-4 w-56" />
            </td>
          </tr>
        ))}
      </GoalProgressHistoryTableFrame>
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </>
  );
}
