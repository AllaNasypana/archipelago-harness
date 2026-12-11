'use client';

import { useI18n } from '@/features/i18n';

/** Shown in place of the options when the search query matches none (P-4). */
export function SelectNoMatches() {
  const { messages } = useI18n();

  return (
    <p role="status" className="px-3 py-2 text-sm text-muted-foreground">
      {messages.fields.selectNoMatches}
    </p>
  );
}
