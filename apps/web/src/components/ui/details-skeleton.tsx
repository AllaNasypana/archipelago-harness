'use client';

import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

/** Size classes of each `.skeleton` bar: the header (back link, title) and one list per card. */
export type DetailsSkeletonProps = { header: [string, string]; cards: string[][] };

/** Loading placeholder of a details page; announces `common.loading` and shows no real data. */
export function DetailsSkeleton({ header, cards }: DetailsSkeletonProps) {
  const { messages } = useI18n();

  return (
    <>
      <div className="flex flex-col gap-3" aria-busy="true">
        {header.map((size, bar) => (
          <span key={bar} className={cn('skeleton', size)} />
        ))}
        <p role="status" className="sr-only">
          {messages.common.loading}
        </p>
      </div>
      {cards.map((bars, card) => (
        <div key={card} className="card flex flex-col gap-4 p-6">
          {bars.map((size, bar) => (
            <span key={bar} className={cn('skeleton', size)} />
          ))}
        </div>
      ))}
    </>
  );
}
