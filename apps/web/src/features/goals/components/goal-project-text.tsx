'use client';

import { Layers } from 'lucide-react';
import { useId } from 'react';
import { useI18n } from '@/features/i18n';

/** The Goal's Project as text: it cannot be changed (GOAL-AC-09). */
export function GoalProjectText({ name }: { name: string }) {
  const { messages } = useI18n();
  const labelId = useId();
  const hintId = useId();

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={hintId}
      className="flex flex-col gap-1.5"
    >
      <p id={labelId} className="text-sm font-medium text-foreground">
        {messages.goals.form.project}
      </p>
      <p className="flex min-h-10 items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
        <Layers aria-hidden="true" className="size-4 text-muted-foreground" />
        <span className="wrap-anywhere">{name}</span>
      </p>
      <p id={hintId} className="text-xs text-muted-foreground">
        {messages.goals.edit.projectHint}
      </p>
    </div>
  );
}
