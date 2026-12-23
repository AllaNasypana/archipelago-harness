import { Suspense, type ReactElement, type ReactNode } from 'react';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';

export type PeriodBoundaryProps = Pick<DashboardGateProps, 'searchParams'> & {
  fallback: ReactNode;
  children: ReactNode;
};

/**
 * Keyed by the period: without the key a period change keeps the other week on screen until the
 * new one is ready.
 */
export async function KeyedByPeriod({
  searchParams,
  fallback,
  children,
}: PeriodBoundaryProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);

  return (
    <Suspense key={period ?? 'current'} fallback={fallback}>
      {children}
    </Suspense>
  );
}
