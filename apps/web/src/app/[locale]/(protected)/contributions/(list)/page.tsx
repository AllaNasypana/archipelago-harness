import { Suspense } from 'react';
import { ContributionFilterFallback, ContributionFilterGate } from '@/features/contributions';
import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/contributions'>) {
  return { title: getMessages(await resolveLocale(params)).contributions.list.pageTitle };
}

/** The header and the list belong to the group layout; this is the slot of the filter bar. */
export default async function ContributionsPage({ params }: PageProps<'/[locale]/contributions'>) {
  const locale = await resolveLocale(params);
  return (
    <Suspense fallback={<ContributionFilterFallback />}>
      <ContributionFilterGate locale={locale} />
    </Suspense>
  );
}
