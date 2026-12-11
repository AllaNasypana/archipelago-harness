'use client';

import { Check } from 'lucide-react';
import { useI18n } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';

type GoalStatusBadgeProps = { status: Goal['status'] };

export function GoalStatusBadge({ status }: GoalStatusBadgeProps) {
  const { messages } = useI18n();
  const text = messages.goals.details;

  return status === 'completed' ? (
    <span className="badge badge-info">
      <Check aria-hidden="true" className="size-3" />
      {text.statusCompleted}
    </span>
  ) : (
    <span className="badge badge-success">{text.statusActive}</span>
  );
}
