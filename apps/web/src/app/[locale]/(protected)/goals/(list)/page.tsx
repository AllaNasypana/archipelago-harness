import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import {
  GoalFilterFallback,
  GoalFilterGate,
  GoalListCreateAction,
  GoalListEmptyGate,
} from '@/features/goals';
import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/goals'>) {
  return { title: getMessages(await resolveLocale(params)).goals.list.pageTitle };
}

// `searchParams` is passed on unawaited: it is read only inside <Suspense> (pattern 06).
// The rows are the layout's `GoalList`; this page owns the header, the filter row and the empty block.
export default async function GoalsPage({ params, searchParams }: PageProps<'/[locale]/goals'>) {
  const locale = await resolveLocale(params);
  const { list: text } = getMessages(locale).goals;

  return (
    <>
      <PageHeader
        title={text.heading}
        subtitle={text.subtitle}
        actions={
          <Suspense fallback={null}>
            <GoalListCreateAction locale={locale} searchParams={searchParams} />
          </Suspense>
        }
      />
      <Suspense fallback={<GoalFilterFallback />}>
        <GoalFilterGate locale={locale} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <GoalListEmptyGate locale={locale} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
