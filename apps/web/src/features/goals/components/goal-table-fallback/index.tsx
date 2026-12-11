'use client';

import { useI18n } from '@/features/i18n';
import { GoalTableFrame } from '../goal-table-frame';

const ROW_WIDTHS = ['w-3/4 sm:w-48', 'w-full sm:w-64', 'w-1/2 sm:w-40'];

/** `inProject`: the four-column table of Project Details; the section title names it. */
export function GoalTableFallback({ inProject = false }: { inProject?: boolean }) {
  const { messages } = useI18n();
  const mutedLine = inProject ? 'lg:hidden' : 'xl:hidden';

  return (
    <>
      <GoalTableFrame columns={messages.goals.list.columns} busy inProject={inProject}>
        {ROW_WIDTHS.map((width) => (
          <tr key={width} className="data-table-skeleton-row">
            <td className="px-4 py-4">
              <span className={`skeleton h-4 ${width}`} />
              <span className={`skeleton mt-2 h-3 w-24 ${mutedLine}`} />
            </td>
            {inProject ? null : (
              <td className="hidden px-4 py-4 xl:table-cell">
                <span className="skeleton h-4 w-24" />
              </td>
            )}
            <td className="px-2 py-4 sm:px-4">
              <span className="skeleton h-5 w-9 rounded-full" />
            </td>
            <td className="hidden px-4 py-4 lg:table-cell">
              <span className="skeleton h-5 w-16 rounded-full" />
            </td>
            <td className="hidden px-4 py-4 sm:table-cell">
              <span className="skeleton h-4 w-12" />
            </td>
            {inProject ? null : (
              <td className="px-4 py-4">
                <span className="skeleton ml-auto h-4 w-6" />
              </td>
            )}
          </tr>
        ))}
      </GoalTableFrame>
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </>
  );
}
