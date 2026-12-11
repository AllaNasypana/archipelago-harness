'use client';

import { Lock } from 'lucide-react';
import { useI18n } from '@/features/i18n';

/** Stands where Add Contribution would be on a Completed Goal (BR-010). */
export function GoalContributionLocked() {
  const { messages } = useI18n();

  return (
    <p className="hint-line">
      <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{messages.contributions.goalSection.completedLocked}</span>
    </p>
  );
}
