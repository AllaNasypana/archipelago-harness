import type { Locale } from '@/features/i18n';
import { contributionListHref } from './contribution-filters';

/**
 * The list of one Goal up to today, with no `from` (D-04-04) and the Goal's Project when known
 * (D-04-42); without it the Project filter stays on "All" (C1).
 */
export function goalContributionsHref(
  locale: Locale,
  goalId: string,
  projectId: string | null,
  today: string,
): string {
  return contributionListHref(locale, { to: today, projectId: projectId ?? undefined, goalId });
}
