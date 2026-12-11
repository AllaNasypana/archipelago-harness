import { redirect, RedirectType } from 'next/navigation';
import { resolveLocale } from '@/features/i18n';
import { editGoalReturnTarget } from '../../utils/edit-goal-return-target';
import { isGoalEditable } from '../../utils/goal-view-state';
import { requireGoal } from '../../utils/require-goal';
import { requireToday } from '../../utils/require-today';
import { EditGoal } from './edit-goal';
import { GoalLoadError } from '../goal-load-error';

type EditGoalGateProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Reads the Goal and the api's today on the server; an archived Goal or one of an archived Project
 * is read-only, so its edit URL becomes its Details.
 */
export async function EditGoalGate({ params, searchParams }: EditGoalGateProps) {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const returnTo = editGoalReturnTarget(locale, id, await searchParams);
  const [goal, today] = await Promise.all([requireGoal(locale, id), requireToday(locale)]);
  if (!goal) return <GoalLoadError />;
  if (!isGoalEditable(goal)) redirect(`/${locale}/goals/${goal.id}`, RedirectType.replace);
  if (!today) return <GoalLoadError />;
  return <EditGoal goal={goal} today={today} returnTo={returnTo} />;
}
