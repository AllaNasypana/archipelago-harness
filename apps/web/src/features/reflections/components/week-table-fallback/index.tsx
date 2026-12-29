'use client';

import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { WeekTableFrame } from '../week-table-frame';

const WEEK_WIDTHS = ['w-3/4 sm:w-36', 'w-full sm:w-40', 'w-1/2 sm:w-32', 'w-2/3 sm:w-44'];

/** The week table while its first page loads: skeleton rows and a status. */
export function WeekTableFallback() {
  const { messages } = useI18n();

  return (
    <>
      <WeekTableFrame busy>
        {WEEK_WIDTHS.map((width) => (
          <tr key={width} className="data-table-skeleton-row">
            <td className="px-4 py-4 md:px-2 lg:px-4">
              <span className={cn('skeleton h-4', width)} />
            </td>
            <td className="hidden px-4 py-4 sm:table-cell md:px-2 lg:px-4">
              <span className="skeleton h-5 w-32 rounded-full" />
            </td>
            <td className="hidden px-4 py-4 md:table-cell md:px-2 lg:px-4">
              <span className="skeleton h-4 w-32 lg:w-40" />
            </td>
          </tr>
        ))}
      </WeekTableFrame>
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </>
  );
}
