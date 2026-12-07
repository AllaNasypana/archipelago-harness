import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { getMessages, resolveLocale } from '@/features/i18n';
import { ProjectList, ProjectListCreateAction, ProjectTableFallback } from '@/features/projects';

/**
 * Holds the header and the list apart from the page: a status navigation re-runs the page but not
 * this layout, so the rows and the header action stay mounted and only the list key changes
 * (`03-file-conventions/layout.md` → Query params). It reads no data.
 */
export default async function ProjectsListLayout({
  children,
  params,
}: LayoutProps<'/[locale]/projects'>) {
  const locale = await resolveLocale(params);
  const { list: text } = getMessages(locale).projects;

  return (
    <>
      <PageHeader
        title={text.heading}
        subtitle={text.subtitle}
        actions={
          <Suspense fallback={null}>
            <ProjectListCreateAction locale={locale} />
          </Suspense>
        }
      />
      {children}
      <Suspense fallback={<ProjectTableFallback />}>
        <ProjectList locale={locale} />
      </Suspense>
    </>
  );
}
