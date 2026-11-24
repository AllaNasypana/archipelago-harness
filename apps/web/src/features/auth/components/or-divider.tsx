'use client';

import { useI18n } from '@/features/i18n';

export function OrDivider() {
  const { messages } = useI18n();

  return (
    <div className="flex w-full items-center gap-3 text-sm text-muted-foreground">
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      <span>{messages.auth.google.or}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
  );
}
