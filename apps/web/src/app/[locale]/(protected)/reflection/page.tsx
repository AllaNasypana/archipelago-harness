import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { getMessages, resolveLocale } from '@/features/i18n';
import { ReflectionOverview, WeekTableFallback } from '@/features/reflections';

export async function generateMetadata({ params }: PageProps<'/[locale]/reflection'>) {
  return { title: getMessages(await resolveLocale(params)).reflections.overview.pageTitle };
}

export default async function ReflectionPage({ params }: PageProps<'/[locale]/reflection'>) {
  const { overview } = getMessages(await resolveLocale(params)).reflections;

  return (
    <div className="page-column">
      <PageHeader title={overview.heading} subtitle={overview.subtitle} />
      <Suspense fallback={<WeekTableFallback />}>
        <ReflectionOverview />
      </Suspense>
    </div>
  );
}
