import type { ReactElement } from 'react';
import { requireAllProjects, requireGoals, requireTodayWeek } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import { ContributionClearFocus } from './contribution-clear-focus';
import { ContributionFilterBar } from './contribution-filter-bar';

/** The filter bar with the api's week, every Project and every Goal; a failed options read leaves only "All …". */
export async function ContributionFilterGate({
  locale,
}: {
  locale: Locale;
}): Promise<ReactElement> {
  const [week, projects, goals] = await Promise.all([
    requireTodayWeek(locale),
    requireAllProjects(locale),
    requireGoals(locale, { view: 'all' }),
  ]);
  if (week === null) return <ContributionClearFocus locale={locale} />;
  return <ContributionFilterBar week={week} projects={projects ?? []} goals={goals ?? []} />;
}
