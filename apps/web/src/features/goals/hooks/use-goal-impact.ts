'use client';

import { useI18n } from '@/features/i18n';
import { useImpactRead } from '@/hooks/use-impact-read';
import { GOAL_IMPACT_QUERY_KEY } from '../constants';
import { getGoalImpact } from '../requests/get-goal-impact';
import type { UseGoalImpact, UseGoalImpactArgs } from '../types';
import { goalImpactLines } from '../utils/goal-impact-lines';

/** The Weeks a Goal action leaves needing a review, read on every opening of its confirmation. */
export function useGoalImpact({ goalId, kind, isOpen }: UseGoalImpactArgs): UseGoalImpact {
  const { locale, messages } = useI18n();
  const { state, impact, ...rest } = useImpactRead({
    queryKey: [...GOAL_IMPACT_QUERY_KEY, kind, goalId],
    read: (redirectIfEnded) => getGoalImpact(goalId, kind, redirectIfEnded),
    isOpen,
  });

  return {
    state,
    lines: impact ? goalImpactLines(locale, messages, kind, impact) : [],
    ...rest,
  };
}
