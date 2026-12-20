'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import { useEditPage } from '@/hooks/use-edit-page';
import type { Goal } from '@/lib/api/get-goal';
import { markEntryForReload } from '../utils/mark-entry-for-reload';
import { goalStepHref, weeklyFocusHref } from '../utils/wizard-hrefs';

export function useReviewGoalStep(goal: Goal) {
  const { locale } = useI18n();
  const router = useRouter();
  const editPage = useEditPage(goal.version);

  /** A save makes the entry's values and `version` stale; Back must read them again (D-06-35). */
  function handleSaved() {
    markEntryForReload(goalStepHref(locale, goal.project.id, goal.id));
    router.push(weeklyFocusHref(locale, goal.project.id, goal.id));
  }

  return { ...editPage, handleSaved };
}
