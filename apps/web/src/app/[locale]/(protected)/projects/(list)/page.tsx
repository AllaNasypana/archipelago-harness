import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import { ProjectStatusFilter, ProjectStatusFilterFallback } from '@/features/projects';

export async function generateMetadata({ params }: PageProps<'/[locale]/projects'>) {
  return { title: getMessages(await resolveLocale(params)).projects.list.pageTitle };
}

/** The header and the list belong to the group layout: a status navigation keeps them mounted. */
export default async function ProjectsPage({ params }: PageProps<'/[locale]/projects'>) {
  await resolveLocale(params);

  return (
    <Suspense fallback={<ProjectStatusFilterFallback />}>
      <ProjectStatusFilter />
    </Suspense>
  );
}
