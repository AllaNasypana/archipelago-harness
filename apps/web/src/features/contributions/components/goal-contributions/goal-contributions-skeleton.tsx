'use client';

import { useI18n } from '@/features/i18n';
import { GoalContributionsFrame } from './goal-contributions-frame';
import { GoalContributionsSkeletonBody } from './goal-contributions-skeleton-body';

export function GoalContributionsSkeleton() {
  const { messages } = useI18n();

  return (
    <GoalContributionsFrame title={messages.goals.details.contributionsTitle}>
      <GoalContributionsSkeletonBody />
    </GoalContributionsFrame>
  );
}
