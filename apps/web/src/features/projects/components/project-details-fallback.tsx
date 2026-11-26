'use client';

import { useI18n } from '@/features/i18n';

export function ProjectDetailsFallback() {
  const { messages } = useI18n();

  return (
    <>
      <div className="flex flex-col gap-3" aria-busy="true">
        <span className="skeleton h-4 w-20" />
        <span className="skeleton h-8 w-64 max-w-full" />
        <p role="status" className="sr-only">
          {messages.common.loading}
        </p>
      </div>
      <div className="card flex flex-col gap-4 p-6">
        <span className="skeleton h-5 w-24" />
        <span className="skeleton h-4 w-full max-w-md" />
        <span className="skeleton h-4 w-40" />
      </div>
      <div className="card flex flex-col gap-4 p-6">
        <span className="skeleton h-5 w-16" />
        <span className="skeleton h-4 w-48" />
      </div>
    </>
  );
}
