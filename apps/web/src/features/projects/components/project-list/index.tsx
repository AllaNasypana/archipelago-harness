'use client';

import { LoadMore } from '@/components/ui/load-more';
import { useI18n, type Locale } from '@/features/i18n';
import { useProjectList } from '../../hooks/use-project-list';
import { ProjectListEmpty } from './project-list-empty';
import { ProjectListError } from './project-list-error';
import { ProjectTable } from './project-table';
import { ProjectTableFallback } from '../project-table-fallback';

/** The Projects List of the URL's status: states, rows and Load More (D-03-45). */
export function ProjectList({ locale }: { locale: Locale }) {
  const { messages } = useI18n();
  const { view, projects, status, isDimmed, loadMore, retry, rootRef } = useProjectList();

  if (view === 'loading') return <ProjectTableFallback />;
  if (view === 'error') return <ProjectListError retry={retry} />;
  if (view === 'none') return <ProjectListEmpty locale={locale} status={status} />;
  return (
    <div ref={rootRef}>
      <ProjectTable
        locale={locale}
        projects={projects}
        status={status}
        showArchivedBadge={status === 'all'}
        dimmed={isDimmed}
      />
      {loadMore ? <LoadMore {...loadMore} failed={messages.projects.list.loadMore.failed} /> : null}
    </div>
  );
}
