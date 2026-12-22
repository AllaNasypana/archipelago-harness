import { redirect, RedirectType } from 'next/navigation';
import type { JSX } from 'react';
import { requireEligibleGoals, requireWeeklyPlan } from '@/features/focus';
import { requireTodayWeek } from '@/features/goals';
import { getMessages, type Locale } from '@/features/i18n';
import type { WizardQuery } from '../../types';
import { wizardGoalParam, wizardProjectParam } from '../../utils/wizard-project-param';
import { WizardLoadError } from '../wizard-load-error';
import { WeeklyFocusStep } from './weekly-focus-step';

type WeeklyFocusStepGateProps = { locale: Locale; searchParams: Promise<WizardQuery> };

/**
 * Step 3: the plan form of the current week with the Goal of step 2. Anything but an eligible
 * Goal of the Project in a week without a plan leaves to the Dashboard (D-06-05, D-06-36).
 */
export async function WeeklyFocusStepGate({
  locale,
  searchParams,
}: WeeklyFocusStepGateProps): Promise<JSX.Element> {
  const query = await searchParams;
  const project = wizardProjectParam(query);
  const goal = wizardGoalParam(query);
  if (project.kind !== 'id' || goal.kind !== 'id') {
    redirect(`/${locale}/dashboard`, RedirectType.replace);
  }
  const today = await requireTodayWeek(locale);
  const [read, eligibleGoals] = today
    ? await Promise.all([requireWeeklyPlan(locale, today.weekStart), requireEligibleGoals(locale)])
    : [null, null];
  if (!today || !read || !eligibleGoals) {
    return <WizardLoadError text={getMessages(locale).focus.page.loadError} />;
  }
  const opening = eligibleGoals.find(({ goalId }) => goalId === goal.id);
  if (read.plan !== null || opening?.projectId !== project.id) {
    redirect(`/${locale}/dashboard`, RedirectType.replace);
  }
  return <WeeklyFocusStep week={today} eligibleGoals={eligibleGoals} goal={opening} />;
}
