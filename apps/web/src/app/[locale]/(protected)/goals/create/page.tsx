import { Suspense } from 'react';
import { CreateGoalFallback, CreateGoalGate } from '@/features/goals';
import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/goals/create'>) {
  return { title: getMessages(await resolveLocale(params)).goals.create.pageTitle };
}

export default function CreateGoalPage({
  params,
  searchParams,
}: PageProps<'/[locale]/goals/create'>) {
  return (
    <Suspense fallback={<CreateGoalFallback />}>
      <CreateGoalGate params={params} searchParams={searchParams} />
    </Suspense>
  );
}
