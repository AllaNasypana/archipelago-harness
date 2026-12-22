import { redirect, RedirectType } from 'next/navigation';
import type { JSX } from 'react';
import { getMessages, type Locale } from '@/features/i18n';
import { ProjectLoadError } from '@/features/projects';
import type { WizardQuery } from '../../types';
import { requireWizardProject } from '../../utils/require-wizard-project';
import { wizardGoalParam, wizardProjectParam } from '../../utils/wizard-project-param';
import { FirstProjectStep } from './first-project-step';
import { ReviewProjectStep } from './review-project-step';

type FirstProjectStepGateProps = { locale: Locale; searchParams: Promise<WizardQuery> };

/**
 * Step 1: the create form without a `project`, the saved Project in the edit form with one.
 * A `project` that cannot be used leaves to the Dashboard (D-06-05 (c), D-06-36).
 */
export async function FirstProjectStepGate({
  locale,
  searchParams,
}: FirstProjectStepGateProps): Promise<JSX.Element> {
  const param = wizardProjectParam(await searchParams);
  if (param.kind === 'invalid') redirect(`/${locale}/dashboard`, RedirectType.replace);
  const { project: texts } = getMessages(locale).onboarding;
  const isReview = param.kind === 'id';
  const header = (
    <div>
      <h1 className="page-title">{isReview ? texts.reviewHeading : texts.heading}</h1>
      <p className="page-subtitle">{isReview ? texts.reviewSubtitle : texts.subtitle}</p>
    </div>
  );

  if (param.kind === 'none') {
    return (
      <>
        {header}
        <FirstProjectStep />
      </>
    );
  }
  const goal = wizardGoalParam(await searchParams);
  const goalId = goal.kind === 'id' ? goal.id : undefined;
  const project = await requireWizardProject(locale, param.id);
  return (
    <>
      {header}
      {project ? (
        <ReviewProjectStep key={project.id} project={project} goalId={goalId} />
      ) : (
        <ProjectLoadError />
      )}
    </>
  );
}
