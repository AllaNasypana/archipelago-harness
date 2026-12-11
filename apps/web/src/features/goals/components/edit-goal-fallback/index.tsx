'use client';

import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

export function EditGoalFallback() {
  const { messages } = useI18n();

  return (
    <>
      <div className="flex flex-col gap-3" aria-busy="true">
        <span className="skeleton h-4 w-20" />
        <h1 className="page-title">{messages.goals.edit.heading}</h1>
        <p role="status" className="sr-only">
          {messages.common.loading}
        </p>
      </div>
      <div className={cn('card form-card', 'flex flex-col gap-6')}>
        <span className="skeleton h-10 w-full" />
        <span className="skeleton h-16 w-full" />
        <span className="skeleton h-24 w-full" />
      </div>
    </>
  );
}
