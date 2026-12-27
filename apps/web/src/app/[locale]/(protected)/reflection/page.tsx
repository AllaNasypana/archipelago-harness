import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import { ReflectionFallback, ReflectionView } from '@/features/reflections';

export async function generateMetadata({ params }: PageProps<'/[locale]/reflection'>) {
  return { title: getMessages(await resolveLocale(params)).reflections.overview.pageTitle };
}

export default async function ReflectionPage({
  params,
  searchParams,
}: PageProps<'/[locale]/reflection'>) {
  const locale = await resolveLocale(params);

  return (
    <div className="page-column">
      {/* The inner fallback reads the URL, so it needs a boundary of its own above it. */}
      <Suspense fallback={null}>
        <Suspense fallback={<ReflectionFallback />}>
          <ReflectionView locale={locale} searchParams={searchParams} />
        </Suspense>
      </Suspense>
    </div>
  );
}
