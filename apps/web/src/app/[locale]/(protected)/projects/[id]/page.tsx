import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import { ProjectDetailsFallback, ProjectDetailsGate } from '@/features/projects';

export async function generateMetadata({ params }: PageProps<'/[locale]/projects/[id]'>) {
  return { title: getMessages(await resolveLocale(params)).projects.details.pageTitle };
}

// Not async: `[id]` is a fallback param, so `params` is read only inside <Suspense> (pattern 06).
export default function ProjectDetailsPage({ params }: PageProps<'/[locale]/projects/[id]'>) {
  return (
    <Suspense fallback={<ProjectDetailsFallback />}>
      <ProjectDetailsGate params={params} />
    </Suspense>
  );
}
