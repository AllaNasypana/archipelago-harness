'use client';

import { useI18n } from '@/features/i18n';

/** The section card while the week is read: a skeleton heading and rows, announced as loading. */
export function WeekTabFallback() {
  const { messages } = useI18n();

  return (
    <div aria-busy="true" className="card section-card">
      <span className="skeleton h-6 w-40" />
      <div className="flex flex-col gap-3">
        <span className="skeleton h-10 w-2/3" />
        <span className="skeleton h-10 w-1/2" />
        <span className="skeleton h-10 w-3/5" />
      </div>
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
    </div>
  );
}
