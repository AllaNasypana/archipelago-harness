import type { Locale } from '@/features/i18n';
import type { WeeklyFocusTab } from '../types';

/** The page URL of a week and a tab; Plan is the default tab, so it adds no `tab`. */
export function weeklyFocusHref(
  locale: Locale,
  { week, tab }: { week?: string; tab: WeeklyFocusTab },
): string {
  const params = new URLSearchParams();
  if (week) params.set('week', week);
  if (tab !== 'plan') params.set('tab', tab);
  const query = params.toString();
  return `/${locale}/weekly-focus${query ? `?${query}` : ''}`;
}
