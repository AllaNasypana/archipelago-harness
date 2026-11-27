'use client';

import { useI18n } from '@/features/i18n';

export function EditProjectFallback() {
  const { messages } = useI18n();

  return (
    <>
      <div className="flex flex-col gap-3" aria-busy="true">
        <span className="skeleton h-4 w-20" />
        <h1 className="page-title">{messages.projects.edit.heading}</h1>
        <p role="status" className="sr-only">
          {messages.common.loading}
        </p>
      </div>
      <div className="card flex w-full max-w-3xl flex-col gap-6 p-6 sm:p-8">
        <span className="skeleton h-10 w-full" />
        <span className="skeleton h-16 w-full" />
        <span className="skeleton h-24 w-full" />
      </div>
    </>
  );
}
