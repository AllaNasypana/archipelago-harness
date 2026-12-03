import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { GoalListCreateAction, GoalListGate, GoalTableFallback } from '@/features/goals';
import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/goals'>) {
  return { title: getMessages(await resolveLocale(params)).goals.list.pageTitle };
}

export default async function GoalsPage({ params }: PageProps<'/[locale]/goals'>) {
  const locale = await resolveLocale(params);
  const { list: text } = getMessages(locale).goals;

  return (
    <>
      <PageHeader
        title={text.heading}
        subtitle={text.subtitle}
        actions={
          <Suspense fallback={null}>
            <GoalListCreateAction locale={locale} />
          </Suspense>
        }
      />
      <Suspense fallback={<GoalTableFallback />}>
        <GoalListGate locale={locale} />
      </Suspense>
    </>
  );
}
