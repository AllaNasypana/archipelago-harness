import { Eye, Pencil } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button-link';
import {
  formatInteger,
  formatMessage,
  formatPlural,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { ProjectListItem, ProjectStatusFilter } from '../../types';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { ProjectTableFrame } from '../project-table-frame';

type ProjectTableProps = {
  locale: Locale;
  projects: ProjectListItem[];
  status: ProjectStatusFilter;
  showArchivedBadge: boolean;
  /** The rows of the previous status, shown until the new ones arrive. */
  dimmed?: boolean;
};

export function ProjectTable({
  locale,
  projects,
  status: filter,
  showArchivedBadge,
  dimmed,
}: ProjectTableProps) {
  const { projects: text } = getMessages(locale);
  const editQuery = filter === 'all' ? '?from=list&status=all' : '?from=list';

  return (
    <ProjectTableFrame columns={text.list.columns} dimmed={dimmed}>
      {projects.map(({ id, name, priority, status, goalCount: count }) => {
        const href = `/${locale}/projects/${id}`;
        return (
          <tr key={id} className="group data-table-row">
            <th scope="row" className="px-4 py-3 text-left font-normal">
              <span className="data-table-tags">
                <Link href={href} className="link wrap-anywhere font-medium">
                  {name}
                </Link>
                {showArchivedBadge && status === 'archived' ? (
                  <span className="badge badge-neutral">{text.details.statusArchived}</span>
                ) : null}
              </span>
              <p className="data-table-meta sm:hidden">
                {formatPlural(locale, text.list.goalsCount, count)}
              </p>
            </th>
            <td className="px-2 py-3 sm:px-4">
              <PriorityBadge priority={priority} />
            </td>
            <td className="numeric hidden px-2 py-3 sm:table-cell sm:px-4">
              {formatInteger(locale, count)}
            </td>
            <td className="px-2 py-1.5">
              <span className="data-table-actions">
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
