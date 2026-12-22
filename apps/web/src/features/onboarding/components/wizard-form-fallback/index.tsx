'use client';

import { useI18n } from '@/features/i18n';

export function WizardFormFallback() {
  const { messages } = useI18n();

  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <p role="status" className="sr-only">
        {messages.common.loading}
      </p>
      <span className="skeleton h-10 w-full" />
      <span className="skeleton h-16 w-full" />
      <span className="skeleton h-24 w-full" />
    </div>
  );
}
