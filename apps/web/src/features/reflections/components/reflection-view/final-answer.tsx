'use client';

import type { ReactElement } from 'react';
import { useI18n } from '@/features/i18n';

type FinalAnswerProps = { label: string; value: string };

/** One answer of a finalized week as text, its line breaks kept. */
export function FinalAnswer({ label, value }: FinalAnswerProps): ReactElement {
  const { messages } = useI18n();

  return (
    <div className="field-group">
      <h3 className="text-sm font-medium">{label}</h3>
      {value.trim() ? (
        <p className="readonly-field wrap-anywhere whitespace-pre-line">{value}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {messages.reflections.week.answers.noAnswer}
        </p>
      )}
    </div>
  );
}
