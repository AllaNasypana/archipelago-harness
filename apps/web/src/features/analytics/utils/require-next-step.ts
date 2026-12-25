import 'server-only';
import { requireEligibleGoals } from '@/features/focus';
import { requireAllProjects, requireHasAnyGoal } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import type { NextStep } from '../types';

/**
 * The next step of a Current Week without a plan; each read is made only while the answers before
 * it leave the step open. `null`: a read failed. An ended session redirects inside the reads.
 */
export async function requireNextStep(locale: Locale, hasTime: boolean): Promise<NextStep | null> {
  const goals = await requireEligibleGoals(locale);
  if (!goals) return null;
  if (goals.length > 0) return { kind: 'plan' };

  const projects = await requireAllProjects(locale);
  if (!projects) return null;
  if (projects.length === 0) return { kind: 'first_project' };
  const active = projects.filter((project) => !project.archived);
  if (active.length === 0) return { kind: 'projects' };
  // A Contribution needs a Goal and Goals are never deleted, so with time a Goal exists.
  if (hasTime) return { kind: 'goals' };

  const hasAnyGoal = await requireHasAnyGoal(locale);
  if (hasAnyGoal === null) return null;
  return hasAnyGoal
    ? { kind: 'goals' }
    : { kind: 'first_goal', projects: active.map(({ id, name }) => ({ id, name })) };
}
