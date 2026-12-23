import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { PillLinkSkeletonRow } from '@/components/ui/pill-link-skeleton-row';
import {
  CurrentWeekBadge,
  PeriodBoundary,
  PeriodPills,
  SummaryFallback,
  SummaryGate,
  WeekRangeFallback,
  WeekRangeGate,
} from '@/features/analytics';
import { getMessages, resolveLocale } from '@/features/i18n';

export async function generateMetadata({ params }: PageProps<'/[locale]/dashboard'>) {
  return { title: getMessages(await resolveLocale(params)).dashboard.pageTitle };
}

export default async function DashboardPage({
  params,
  searchParams,
}: PageProps<'/[locale]/dashboard'>) {
  const locale = await resolveLocale(params);
  const { dashboard } = getMessages(locale);
  const gateProps = { locale, searchParams };

  return (
    <>
      <PageHeader
        title={dashboard.heading}
        subtitleSlot={
          <PeriodBoundary searchParams={searchParams} fallback={<WeekRangeFallback />}>
            <WeekRangeGate {...gateProps} />
          </PeriodBoundary>
        }
      >
        <Suspense fallback={null}>
          <CurrentWeekBadge {...gateProps} />
        </Suspense>
      </PageHeader>
      <Suspense fallback={<PillLinkSkeletonRow count={2} />}>
        <PeriodPills />
      </Suspense>
      <PeriodBoundary searchParams={searchParams} fallback={<SummaryFallback />}>
        <SummaryGate {...gateProps} />
      </PeriodBoundary>
    </>
  );
}
