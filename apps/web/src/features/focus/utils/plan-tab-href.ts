import type { Locale } from '@/features/i18n';
import type { WeekView } from '../types';
import { weekBadgeKind } from './week-badge-kind';
import { weeklyFocusHref } from './weekly-focus-href';

/** The Plan tab of the view's week; a past or finalized week has none to go to. */
export function planTabHref(locale: Locale, view: WeekView): string | null {
  if (['past', 'finalized'].includes(weekBadgeKind(view))) return null;
  return weeklyFocusHref(locale, { week: view.weekStart, tab: 'plan' });
}
