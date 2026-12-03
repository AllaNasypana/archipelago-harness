'use client';

import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

/** The form card while the Projects load; the page header stays outside Suspense. */
export function CreateGoalFallback() {
  const { messages } = useI18n();

  return (
    <div className={cn('card form-card', 'flex flex-col gap-6')} aria-busy="true">
      <span className="skeleton h-10 w-full" />
      <span className="skeleton h-10 w-full" />
      <span className="skeleton h-16 w-full" />
      <span className="skeleton h-24 w-full" />
      <span className="skeleton h-10 w-full sm:w-56" />
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </div>
  );
}
