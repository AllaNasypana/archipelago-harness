'use client';

import { useI18n } from '@/features/i18n';

/** The loading list item of an impact read. */
export function ImpactLoadingLine() {
  const { messages } = useI18n();

  return (
    <li>
      <span role="status" className="text-muted-foreground">
        {messages.common.impact.loading}
      </span>
    </li>
  );
}
