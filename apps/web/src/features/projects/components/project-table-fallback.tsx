'use client';

import { useI18n } from '@/features/i18n';
import { ProjectTableFrame } from './project-table-frame';

const ROW_WIDTHS = ['w-40', 'w-56', 'w-32'];

export function ProjectTableFallback() {
  const { messages } = useI18n();

  return (
    <>
      <ProjectTableFrame columns={messages.projects.list.columns} busy>
        {ROW_WIDTHS.map((width) => (
          <tr key={width} className="border-b border-border last:border-0">
            <td className="px-4 py-4">
              <span className={`skeleton h-4 ${width}`} />
            </td>
            <td className="px-2 py-4 sm:px-4">
              <span className="skeleton h-5 w-9 rounded-full" />
            </td>
            <td className="px-2 py-4 sm:px-4">
              <span className="skeleton h-4 w-4" />
            </td>
            <td className="px-4 py-4">
              <span className="skeleton ml-auto h-4 w-14" />
            </td>
          </tr>
        ))}
      </ProjectTableFrame>
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </>
  );
}
