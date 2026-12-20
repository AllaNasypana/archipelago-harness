import { redirect, RedirectType } from 'next/navigation';
import type { JSX } from 'react';
import { CreateGoalLoadError, requireActiveProjects, requireToday } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import type { WizardQuery } from '../../types';
import { wizardProjectParam } from '../../utils/wizard-project-param';
import { FirstGoalStep } from './first-goal-step';

type FirstGoalStepGateProps = { locale: Locale; searchParams: Promise<WizardQuery> };

/**
 * Step 2: the Create Goal form with the Project of step 1. A `project` that is not among the
 * Active Projects leaves to the Dashboard (D-06-05 (c), D-06-36).
 */
export async function FirstGoalStepGate({
  locale,
  searchParams,
}: FirstGoalStepGateProps): Promise<JSX.Element> {
  const param = wizardProjectParam(await searchParams);
  if (param.kind !== 'id') redirect(`/${locale}/dashboard`, RedirectType.replace);
  const [projects, today] = await Promise.all([
    requireActiveProjects(locale),
    requireToday(locale),
  ]);
  if (!projects || !today) return <CreateGoalLoadError />;
  if (!projects.some(({ id }) => id === param.id)) {
    redirect(`/${locale}/dashboard`, RedirectType.replace);
  }
  return <FirstGoalStep key={param.id} projects={projects} today={today} projectId={param.id} />;
}
