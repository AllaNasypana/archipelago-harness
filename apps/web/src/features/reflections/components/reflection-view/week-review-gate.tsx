import type { ReactElement } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { formatCalendarRange, getMessages, type Locale } from '@/features/i18n';
import { reflectionHref } from '../../utils/reflection-href';
import { requireWeekReview } from '../../utils/require-week-review';
import { WeekStatusBadge } from '../week-status-badge';
import { WeekContent } from './week-content';
import { WeekLoadError } from './week-load-error';

type WeekReviewGateProps = { locale: Locale; week: string };

/**
 * Reads one past week. One header stays mounted for both outcomes, so the focus can move to its
 * title after Try again.
 */
export async function WeekReviewGate({ locale, week }: WeekReviewGateProps): Promise<ReactElement> {
  const review = await requireWeekReview(locale, week);
  const { reflections, dashboard } = getMessages(locale);

  return (
    <>
      <PageHeader
        backHref={reflectionHref(locale)}
        backLabel={reflections.overview.heading}
        title={
          review
            ? formatCalendarRange(locale, review.weekStart, review.weekEnd)
            : dashboard.pastWeek.badge
        }
        subtitle={review ? reflections.week.subtitle[review.status] : undefined}
      >
        {review ? <WeekStatusBadge status={review.status} /> : null}
      </PageHeader>
      {review ? <WeekContent locale={locale} review={review} /> : <WeekLoadError />}
    </>
  );
}
