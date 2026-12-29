import { Suspense, type ReactElement } from 'react';
import { reflectionQuerySchema } from '../../schemas/reflection-query-schema';
import type { ReflectionViewProps } from '../../types';
import { redirectToOverview } from '../../utils/redirect-to-overview';
import { OverviewHeader } from '../overview-header';
import { ReflectionOverview } from '../reflection-overview';
import { WeekReviewFallback } from '../week-review-fallback';
import { WeekReviewGate } from './week-review-gate';

/** The overview, or the page of the week the URL asks for. */
export async function ReflectionView({
  locale,
  searchParams,
}: ReflectionViewProps): Promise<ReactElement> {
  const { week } = reflectionQuerySchema.parse(await searchParams);
  if (week === undefined) {
    return (
      <>
        <OverviewHeader />
        <ReflectionOverview />
      </>
    );
  }
  if (week === null) redirectToOverview(locale);

  // Keyed by the week, so opening another one shows the skeletons (§6).
  return (
    <Suspense key={week} fallback={<WeekReviewFallback />}>
      <WeekReviewGate locale={locale} week={week} />
    </Suspense>
  );
}
