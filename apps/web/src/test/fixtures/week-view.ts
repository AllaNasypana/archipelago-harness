import type { WeekView } from '@/features/focus/types';

/** The current week (Mon 2026-11-23 – Sun 2026-11-29), a Wednesday, four weeks plannable ahead. */
export function weekView(overrides: Partial<WeekView> = {}): WeekView {
  return {
    today: '2026-11-25',
    weekStart: '2026-11-23',
    weekEnd: '2026-11-29',
    kind: 'current',
    finalized: false,
    plannable: true,
    reviewable: false,
    currentWeekStart: '2026-11-23',
    lastPlannableWeekStart: '2026-12-21',
    lastPlannableWeekEnd: '2026-12-27',
    previousWeekStart: '2026-11-16',
    nextWeekStart: '2026-11-30',
    ...overrides,
  };
}
