'use client';

import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

const NOTE_WIDTHS = ['sm:w-48', 'sm:w-64', 'sm:w-40'];

/** The summary bar and rows of the section while it loads, without the frame. */
export function GoalContributionsSkeletonBody() {
  const { messages } = useI18n();

  return (
    <>
      <span className="skeleton h-4 w-48 max-w-full" />
      <table aria-hidden="true" className="data-table">
        <tbody>
          {NOTE_WIDTHS.map((width) => (
            <tr key={width} className="data-table-skeleton-row">
              <td className="px-4 py-4">
                <span className="skeleton h-4 w-3/4 sm:w-20" />
              </td>
              <td className="px-4 py-4">
                <span className="skeleton h-4 w-2/3 sm:w-16" />
              </td>
              <td className="hidden px-4 py-4 sm:table-cell">
                <span className={cn('skeleton h-4', width)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </>
  );
}
