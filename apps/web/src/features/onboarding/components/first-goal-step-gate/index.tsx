import { redirect, RedirectType } from 'next/navigation';
import type { JSX } from 'react';
import { CreateGoalLoadError, requireActiveProjects, requireToday } from '@/features/goals';
import { getMessages, type Locale } from '@/features/i18n';
import type { WizardQuery } from '../../types';
import { requireWizardGoal } from '../../utils/require-wizard-goal';
import { wizardGoalParam, wizardProjectParam } from '../../utils/wizard-project-param';
import { WizardLoadError } from '../wizard-load-error';
import { FirstGoalStep } from './first-goal-step';
import { ReviewGoalStep } from './review-goal-step';

type FirstGoalStepGateProps = { locale: Locale; searchParams: Promise<WizardQuery> };

/**
 * Step 2: the Create Goal form with the Project of step 1, or with a `goal` the saved Goal in
 * the Edit Goal form. A `project` or `goal` that cannot be used leaves to the Dashboard
 * (D-06-05 (c), D-06-36).
 */
export async function FirstGoalStepGate({
  locale,
  searchParams,
}: FirstGoalStepGateProps): Promise<JSX.Element> {
  const query = await searchParams;
  const project = wizardProjectParam(query);
  const goalParam = wizardGoalParam(query);
  if (project.kind !== 'id' || goalParam.kind === 'invalid') {
    redirect(`/${locale}/dashboard`, RedirectType.replace);
  }
  const { goal: texts } = getMessages(locale).onboarding;
  const isReview = goalParam.kind === 'id';
  const header = (
    <div>
      <h1 className="page-title">{isReview ? texts.reviewHeading : texts.heading}</h1>
      <p className="page-subtitle">{isReview ? texts.reviewSubtitle : texts.subtitle}</p>
    </div>
  );

  if (goalParam.kind === 'id') {
    const [goal, today] = await Promise.all([
      requireWizardGoal(locale, goalParam.id, project.id),
      requireToday(locale),
    ]);
    return (
      <>
        {header}
        {goal && today ? (
          <ReviewGoalStep key={goal.id} goal={goal} today={today} />
        ) : (
          <WizardLoadError text={getMessages(locale).goals.details.loadError} />
        )}
      </>
    );
  }

  const [projects, today] = await Promise.all([
    requireActiveProjects(locale),
    requireToday(locale),
  ]);
  if (projects && !projects.some(({ id }) => id === project.id)) {
    redirect(`/${locale}/dashboard`, RedirectType.replace);
  }
  return (
    <>
      {header}
      {projects && today ? (
        <FirstGoalStep key={project.id} projects={projects} today={today} projectId={project.id} />
      ) : (
        <CreateGoalLoadError />
      )}
    </>
  );
}
