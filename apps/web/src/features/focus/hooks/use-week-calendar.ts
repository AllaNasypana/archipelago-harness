import { useRouter } from 'next/navigation';
import type { Locale } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import type { WeekView, WeeklyFocusTab } from '../types';
import { markWeekFocus } from '../utils/pending-week-focus';
import { weeklyFocusHref } from '../utils/weekly-focus-href';

/** A calendar day opens its week (the server corrects it to the Monday); a shown day does not. */
export function useWeekCalendar(locale: Locale, view: WeekView, tab: WeeklyFocusTab) {
  const router = useRouter();
  const guard = useLeaveGuard();

  function handleChoose(day: string) {
    if (day >= view.weekStart && day <= view.weekEnd) return;
    markWeekFocus('range');
    const open = () => router.push(weeklyFocusHref(locale, { week: day, tab }));
    if (guard.isArmed()) guard.request(open);
    else open();
  }

  return { handleChoose };
}
