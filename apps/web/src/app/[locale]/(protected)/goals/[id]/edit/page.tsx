import { Suspense } from 'react';
import { EditGoalFallback, EditGoalGate } from '@/features/goals';
import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/goals/[id]/edit'>) {
  return { title: getMessages(await resolveLocale(params)).goals.edit.pageTitle };
}

// Not async: `[id]` is a fallback param, so `params` is read only inside <Suspense> (pattern 06).
export default function EditGoalPage({
  params,
  searchParams,
}: PageProps<'/[locale]/goals/[id]/edit'>) {
  return (
    <Suspense fallback={<EditGoalFallback />}>
      <EditGoalGate params={params} searchParams={searchParams} />
    </Suspense>
  );
}
