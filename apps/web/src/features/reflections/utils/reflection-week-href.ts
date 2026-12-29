import type { Locale } from '@/features/i18n';

/** The page of one week, named by its Monday. */
export function reflectionWeekHref(locale: Locale, weekStart: string): string {
  return `/${locale}/reflection?week=${weekStart}`;
}
