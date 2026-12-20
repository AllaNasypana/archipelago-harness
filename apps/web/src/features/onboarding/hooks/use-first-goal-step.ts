'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import type { CreatedGoal } from '@/types/goal';
import { markEntryForReload } from '../utils/mark-entry-for-reload';
import { goalStepHref, weeklyFocusHref } from '../utils/wizard-hrefs';

export function useFirstGoalStep() {
  const { locale } = useI18n();
  const router = useRouter();

  /** The Goal's own Project: `project_archived` may have moved it from the one in the URL. */
  function handleCreated(goal: CreatedGoal) {
    markEntryForReload(goalStepHref(locale, goal.projectId, goal.id));
    router.push(weeklyFocusHref(locale, goal.projectId, goal.id));
  }

  return { handleCreated };
}
