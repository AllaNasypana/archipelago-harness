import type { ReactElement } from 'react';
import { SummarySkeleton } from '@/components/ui/summary-skeleton';

export function DashboardFallback(): ReactElement {
  return <SummarySkeleton sections={3} />;
}
