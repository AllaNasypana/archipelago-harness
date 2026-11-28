import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import { requireProjects } from '../utils/require-projects';
import { ProjectListEmpty } from './project-list-empty';
import { ProjectListError } from './project-list-error';
import { ProjectTable } from './project-table';

type ProjectListGateProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Reads the Projects of the URL's status on the server, so the client gets no token and no extra data. */
export async function ProjectListGate({
  locale,
  searchParams,
}: ProjectListGateProps): Promise<ReactElement> {
  const { status } = projectListFilterSchema.parse(await searchParams);
  const projects = await requireProjects(locale, status);
  if (!projects) return <ProjectListError />;
  if (projects.length === 0) return <ProjectListEmpty locale={locale} status={status} />;
  return (
    <ProjectTable
      locale={locale}
      projects={projects}
      status={status}
      showArchivedBadge={status === 'all'}
    />
  );
}
