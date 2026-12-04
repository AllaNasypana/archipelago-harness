import type { Locale } from '@/features/i18n';

/** The Create Goal link of a Project: the form opens with the Project chosen. */
export function createGoalHref(locale: Locale, projectId: string): string {
  return `/${locale}/goals/create?projectId=${encodeURIComponent(projectId)}`;
}
