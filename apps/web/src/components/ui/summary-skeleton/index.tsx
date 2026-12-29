'use client';

import type { ReactElement } from 'react';
import { SummaryGrid } from '@/components/ui/summary-grid';
import { useI18n } from '@/features/i18n';

/** The loading state of the three Summary Cards and the section cards under them. */
export function SummarySkeleton({ sections }: { sections: number }): ReactElement {
  const { messages } = useI18n();

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{messages.common.loading}</span>
      <div aria-hidden="true" className="page-column">
        <SummaryGrid>
          {[0, 1, 2].map((card) => (
            <div key={card} className="card flex flex-col gap-2">
              <dt>
                <span className="skeleton h-4 w-24" />
              </dt>
              <dd>
                <span className="skeleton h-7 w-28" />
              </dd>
              <dd>
                <span className="skeleton h-3 w-40" />
              </dd>
            </div>
          ))}
        </SummaryGrid>
        {Array.from({ length: sections }, (_, section) => (
          <div key={section} className="card section-card">
            <span className="skeleton h-5 w-48" />
            {[0, 1, 2].map((row) => (
              <span key={row} className="skeleton h-10 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
