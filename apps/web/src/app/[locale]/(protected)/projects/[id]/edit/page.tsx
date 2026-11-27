import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import { EditProjectFallback, EditProjectGate } from '@/features/projects';

export async function generateMetadata({ params }: PageProps<'/[locale]/projects/[id]/edit'>) {
  return { title: getMessages(await resolveLocale(params)).projects.edit.pageTitle };
}

// Not async: `[id]` is a fallback param, so `params` is read only inside <Suspense> (pattern 06).
export default function EditProjectPage({
  params,
  searchParams,
}: PageProps<'/[locale]/projects/[id]/edit'>) {
  return (
    <Suspense fallback={<EditProjectFallback />}>
      <EditProjectGate params={params} searchParams={searchParams} />
    </Suspense>
  );
}
