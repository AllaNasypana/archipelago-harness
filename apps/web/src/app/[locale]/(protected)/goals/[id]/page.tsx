import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import { GoalDetailsFallback, GoalDetailsGate } from '@/features/goals';

export async function generateMetadata({ params }: PageProps<'/[locale]/goals/[id]'>) {
  return { title: getMessages(await resolveLocale(params)).goals.details.pageTitle };
}

// Not async: `[id]` is a fallback param, so `params` is read only inside <Suspense> (pattern 06).
export default function GoalDetailsPage({ params }: PageProps<'/[locale]/goals/[id]'>) {
  return (
    <Suspense fallback={<GoalDetailsFallback />}>
      <GoalDetailsGate params={params} />
    </Suspense>
  );
}
