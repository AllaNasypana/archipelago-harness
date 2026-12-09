import 'server-only';
import { requireGoals, requireToday } from '@/features/goals';
import { getMessages, type Locale } from '@/features/i18n';
import type { ContributionFormData } from '../types';
import { toGoalOptions } from './to-goal-options';

/**
 * The api's today and the Goal choices, `null` when either is unreadable. Both reads are cached
 * per request by their own helpers, so the gates may each call this.
 */
export async function requireContributionForm(
  locale: Locale,
): Promise<ContributionFormData | null> {
  const [today, goals] = await Promise.all([
    requireToday(locale),
    requireGoals(locale, { view: 'active', status: 'active' }),
  ]);
  if (today === null || goals === null) return null;
  return {
    today,
    goals: toGoalOptions(goals, getMessages(locale).contributions.form.goalOption),
  };
}
