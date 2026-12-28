import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { PillLinkSkeletonRow } from '@/components/ui/pill-link-skeleton-row';
import {
  CurrentWeekBadge,
  DashboardFallback,
  DashboardGate,
  PastWeekBadgeGate,
  PeriodBoundary,
  PeriodPills,
  PlanLinkGate,
  ReviewWeekGate,
  UpdatedNotice,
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
        actions={
          <PeriodBoundary searchParams={searchParams} fallback={null}>
            <div className="flex flex-col gap-2 empty:hidden sm:flex-row">
              <PlanLinkGate {...gateProps} />
              <ReviewWeekGate {...gateProps} />
            </div>
          </PeriodBoundary>
        }
      >
        <Suspense fallback={null}>
          <CurrentWeekBadge {...gateProps} />
        </Suspense>
        <PeriodBoundary searchParams={searchParams} fallback={null}>
          <PastWeekBadgeGate {...gateProps} />
        </PeriodBoundary>
      </PageHeader>
      <Suspense fallback={<PillLinkSkeletonRow count={2} />}>
        <PeriodPills />
      </Suspense>
      <UpdatedNotice />
      <PeriodBoundary searchParams={searchParams} fallback={<DashboardFallback />}>
        <DashboardGate {...gateProps} />
      </PeriodBoundary>
    </>
  );
}
