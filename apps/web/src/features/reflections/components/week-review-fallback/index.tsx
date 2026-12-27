'use client';

import type { ReactElement } from 'react';
import { SummarySkeleton } from '@/components/ui/summary-skeleton';

/** The week page while the week is read: bars for the back link and the title, then skeletons. */
export function WeekReviewFallback(): ReactElement {
  return (
    <>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <span className="skeleton h-4 w-32" />
        <span className="skeleton h-8 w-64" />
      </div>
      <SummarySkeleton sections={3} />
    </>
  );
}
