import 'server-only';
import { requireAllProjects, requireGoals, requireToday } from '@/features/goals';
import { getMessages, type Locale } from '@/features/i18n';
import type { ContributionFormData } from '../types';
import { offeredProjects } from './offered-projects';
import { toGoalOptions } from './to-goal-options';

/**
 * The api's today, the Goal choices and the Projects that own them, `null` when any read fails.
 * The reads are cached per request by their own helpers, so the gates may each call this.
 */
export async function requireContributionForm(
  locale: Locale,
): Promise<ContributionFormData | null> {
  const [today, goals, projects] = await Promise.all([
    requireToday(locale),
    requireGoals(locale, { view: 'active', status: 'active' }),
    requireAllProjects(locale),
  ]);
  if (today === null || goals === null || projects === null) return null;
  const goalOptions = toGoalOptions(goals, getMessages(locale).contributions.form.goalOption);
  return { today, goals: goalOptions, projects: offeredProjects(projects, goalOptions) };
}
