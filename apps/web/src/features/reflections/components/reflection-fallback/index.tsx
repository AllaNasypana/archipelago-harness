'use client';

import { useSearchParams } from 'next/navigation';
import type { ReactElement } from 'react';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { reflectionQuerySchema } from '../../schemas/reflection-query-schema';
import { OverviewHeader } from '../overview-header';
import { WeekReviewFallback } from '../week-review-fallback';
import { WeekTableFallback } from '../week-table-fallback';

/** The skeletons of the view the URL asks for. */
export function ReflectionFallback(): ReactElement {
  const { week } = reflectionQuerySchema.parse(searchParamsRecord(useSearchParams()));

  return week ? (
    <WeekReviewFallback />
  ) : (
    <>
      <OverviewHeader />
      <WeekTableFallback />
    </>
  );
}
