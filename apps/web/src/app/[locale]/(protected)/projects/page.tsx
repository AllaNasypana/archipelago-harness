import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { getMessages, resolveLocale } from '@/features/i18n';
import {
  ProjectListCreateAction,
  ProjectListGate,
  ProjectStatusFilter,
  ProjectStatusFilterFallback,
  ProjectTableFallback,
} from '@/features/projects';

export async function generateMetadata({ params }: PageProps<'/[locale]/projects'>) {
  return { title: getMessages(await resolveLocale(params)).projects.list.pageTitle };
}

// `searchParams` is passed on unawaited: it is read only inside <Suspense> (pattern 06).
export default async function ProjectsPage({
  params,
  searchParams,
}: PageProps<'/[locale]/projects'>) {
  const locale = await resolveLocale(params);
  const { list: text } = getMessages(locale).projects;

  return (
    <>
      <PageHeader
        title={text.heading}
        subtitle={text.subtitle}
        actions={
          <Suspense fallback={null}>
            <ProjectListCreateAction locale={locale} searchParams={searchParams} />
          </Suspense>
        }
      />
      <Suspense fallback={<ProjectStatusFilterFallback />}>
        <ProjectStatusFilter />
      </Suspense>
      <Suspense fallback={<ProjectTableFallback />}>
        <ProjectListGate locale={locale} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
