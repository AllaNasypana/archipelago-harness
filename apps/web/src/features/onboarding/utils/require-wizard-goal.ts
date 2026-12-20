import 'server-only';
import { redirect, RedirectType } from 'next/navigation';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getGoal, type Goal } from '@/lib/api/get-goal';

const UNUSABLE_CODES = ['forbidden', 'goal_not_found', 'validation_failed'];

// One NestJS call per request render; only the never-throwing read is cached.
const readGoal = cache(getGoal);

/**
 * The Active Goal of the wizard's Project, `null` when it could not be read; an archived,
 * Completed, foreign, unknown or malformed one leaves to the Dashboard (D-06-36).
 */
export async function requireWizardGoal(
  locale: Locale,
  goalId: string,
  projectId: string,
): Promise<Goal | null> {
  const result = await readGoal(goalId);
  if (result.ok) {
    const { archived, status, project } = result.data;
    if (archived || status !== 'active' || project.archived || project.id !== projectId) {
      redirect(`/${locale}/dashboard`, RedirectType.replace);
    }
    return result.data;
  }
  const { code } = result.error;
  await redirectIfSessionEnded(locale, code);
  if (UNUSABLE_CODES.includes(code)) redirect(`/${locale}/dashboard`, RedirectType.replace);
  return null;
}
