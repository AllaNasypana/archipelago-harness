import type { Locale } from '@/features/i18n';

/** The list of one Goal up to today, with no `from` (D-04-04, D-04-16). */
export function goalContributionsHref(locale: Locale, goalId: string, today: string): string {
  return `/${locale}/contributions?${new URLSearchParams({ goalId, to: today })}`;
}
