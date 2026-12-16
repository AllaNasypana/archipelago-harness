import type { Locale } from '@/features/i18n';
import type { WeekStepHrefs, WeekView, WeeklyFocusTab } from '../types';
import { weeklyFocusHref } from './weekly-focus-href';

/** The links of the week control, `null` where one is disabled or not shown (BR-020 D40). */
export function weekStepHrefs(locale: Locale, view: WeekView, tab: WeeklyFocusTab): WeekStepHrefs {
  const link = (week: string) => weeklyFocusHref(locale, { week, tab });
  const { previousWeekStart, nextWeekStart } = view;
  const canStepNext = nextWeekStart !== null && view.weekStart < view.lastPlannableWeekStart;
  return {
    previous: previousWeekStart === null ? null : link(previousWeekStart),
    next: canStepNext ? link(nextWeekStart) : null,
    current: view.kind === 'current' ? null : link(view.currentWeekStart),
  };
}
