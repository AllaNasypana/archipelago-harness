import { Eye } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button-link';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { formatMessage, formatPercent, getMessages, type Locale } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { GoalStatusBadge } from './goal-status-badge';
import { GoalTableFrame } from './goal-table-frame';

type GoalTableProps = { locale: Locale; goals: Goal[]; showArchivedBadge?: boolean };

export function GoalTable({ locale, goals, showArchivedBadge = false }: GoalTableProps) {
  const { list, details } = getMessages(locale).goals;
  const statusText = { active: details.statusActive, completed: details.statusCompleted };

  return (
    <GoalTableFrame columns={list.columns}>
      {goals.map(({ id, name, priority, status, archived, progress, project }) => {
        const href = `/${locale}/goals/${id}`;
        const percent = formatPercent(locale, progress);
        return (
          <tr key={id} className="group data-table-row">
            <th scope="row" className="px-4 py-3 text-left font-normal">
              <span className="data-table-tags">
                <Link href={href} className="link wrap-anywhere font-medium">
                  {name}
                </Link>
                {showArchivedBadge && archived ? (
                  <span className="badge badge-neutral">{details.archived}</span>
                ) : null}
              </span>
              <p className="data-table-meta xl:hidden">
                <span>
                  {project.name}
                  {project.archived ? ` ${list.projectArchivedSuffix}` : ''}
                </span>
                <span className="lg:hidden"> · </span>
                <span className="lg:hidden">{statusText[status]}</span>
                <span className="numeric sm:hidden"> · {percent}</span>
              </p>
            </th>
            <td className="hidden px-4 py-3 xl:table-cell">
              <span className="data-table-tags">
                <span className="wrap-anywhere">{project.name}</span>
                {project.archived ? (
                  <span className="badge badge-neutral">{details.projectArchived}</span>
                ) : null}
              </span>
            </td>
            <td className="px-2 py-3 sm:px-4">
              <PriorityBadge priority={priority} />
            </td>
            <td className="hidden px-4 py-3 lg:table-cell">
              <GoalStatusBadge status={status} />
            </td>
            <td className="hidden px-4 py-3 sm:table-cell">
              <span className="flex items-center gap-2">
                <ProgressBar value={progress} size="sm" className="hidden lg:block" />
                <span className="numeric">{percent}</span>
              </span>
            </td>
            <td className="px-2 py-1.5">
              <span className="data-table-actions">
                <ButtonLink
                  href={href}
                  variant="ghost"
                  size="icon"
                  aria-label={formatMessage(list.view, { name })}
                  className="hidden text-muted-foreground sm:inline-flex"
                >
                  <Eye aria-hidden="true" className="size-4" />
                </ButtonLink>
              </span>
            </td>
          </tr>
        );
      })}
    </GoalTableFrame>
  );
}
