import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import {
  WeekBadgeGate,
  WeekBannerGate,
  WeekControlFallback,
  WeekControlGate,
  WeekTabFallback,
  WeekTabGate,
  WeekTabs,
  WeekTabsFallback,
} from '@/features/focus';
import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/weekly-focus'>) {
  return { title: getMessages(await resolveLocale(params)).focus.page.pageTitle };
}

// `searchParams` is passed on unawaited: each gate reads it inside its own <Suspense> (pattern 06).
export default async function WeeklyFocusPage({
  params,
  searchParams,
}: PageProps<'/[locale]/weekly-focus'>) {
  const { heading, subtitle } = getMessages(await resolveLocale(params)).focus.page;

  return (
    <div className="page-column">
      <PageHeader
        title={heading}
        subtitle={subtitle}
        actions={
          <Suspense fallback={<WeekControlFallback />}>
            <WeekControlGate params={params} searchParams={searchParams} />
          </Suspense>
        }
      >
        <Suspense fallback={null}>
          <WeekBadgeGate params={params} searchParams={searchParams} />
        </Suspense>
      </PageHeader>
      <Suspense fallback={null}>
        <WeekBannerGate params={params} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<WeekTabsFallback />}>
        <WeekTabs />
      </Suspense>
      <Suspense fallback={<WeekTabFallback />}>
        <WeekTabGate params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
