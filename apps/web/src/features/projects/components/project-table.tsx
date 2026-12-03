import { Eye, Pencil } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button-link';
import { formatMessage, getMessages, type Locale } from '@/features/i18n';
import type { ProjectSummary } from '@/lib/api/get-project';
import type { ProjectStatusFilter } from '../types';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { ProjectTableFrame } from './project-table-frame';

type ProjectTableProps = {
  locale: Locale;
  projects: ProjectSummary[];
  status: ProjectStatusFilter;
  showArchivedBadge: boolean;
};

export function ProjectTable({
  locale,
  projects,
  status: filter,
  showArchivedBadge,
}: ProjectTableProps) {
  const { projects: text } = getMessages(locale);
  const editQuery = filter === 'all' ? '?from=list&status=all' : '?from=list';

  return (
    <ProjectTableFrame columns={text.list.columns}>
      {projects.map(({ id, name, priority, status }) => {
        const href = `/${locale}/projects/${id}`;
        return (
          <tr key={id} className="group border-b border-border last:border-0 hover:bg-muted">
            <th scope="row" className="px-4 py-3 text-left font-normal">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Link href={href} className="link wrap-anywhere font-medium">
                  {name}
                </Link>
                {showArchivedBadge && status === 'archived' ? (
                  <span className="badge badge-neutral">{text.details.statusArchived}</span>
                ) : null}
              </span>
              <p className="mt-0.5 text-xs text-muted-foreground group-hover:text-foreground sm:hidden">
                {formatMessage(text.list.goalsCount, { count: 0 })}
              </p>
            </th>
            <td className="px-2 py-3 sm:px-4">
              <PriorityBadge priority={priority} />
            </td>
            <td className="numeric hidden px-2 py-3 sm:table-cell sm:px-4">0</td>
            <td className="px-2 py-1.5">
              <span className="flex justify-end gap-1">
                <ButtonLink
                  href={href}
                  variant="ghost"
                  size="icon"
                  aria-label={formatMessage(text.list.view, { name })}
                  className="hidden text-muted-foreground sm:inline-flex"
                >
                  <Eye aria-hidden="true" className="size-4" />
                </ButtonLink>
                {status === 'active' ? (
                  <ButtonLink
                    href={`${href}/edit${editQuery}`}
                    variant="ghost"
                    size="icon"
                    aria-label={formatMessage(text.list.edit, { name })}
                    className="text-muted-foreground"
                  >
                    <Pencil aria-hidden="true" className="size-4" />
                  </ButtonLink>
                ) : null}
              </span>
            </td>
          </tr>
        );
      })}
    </ProjectTableFrame>
  );
}
