'use client';

import type { ReactElement } from 'react';
import { useI18n } from '@/features/i18n';
import { SummaryGrid } from '../summary-grid';

export function SummaryFallback(): ReactElement {
  const { messages } = useI18n();

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{messages.common.loading}</span>
      <div aria-hidden="true">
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
      </div>
    </div>
  );
}
