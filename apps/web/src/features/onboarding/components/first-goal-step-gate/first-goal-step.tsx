'use client';

import { CreateGoalForm } from '@/features/goals/client';
import { useI18n } from '@/features/i18n';
import type { ProjectOption } from '@/types/project';
import { useFirstGoalStep } from '../../hooks/use-first-goal-step';
import { projectStepHref } from '../../utils/wizard-hrefs';
import { WizardBackLink } from '../wizard-back-link';

type FirstGoalStepProps = { projects: ProjectOption[]; today: string; projectId: string };

export function FirstGoalStep({ projects, today, projectId }: FirstGoalStepProps) {
  const { locale, messages } = useI18n();
  const { handleCreated } = useFirstGoalStep();

  return (
    <CreateGoalForm
      projects={projects}
      today={today}
      initialProjectId={projectId}
      onCreated={handleCreated}
      isNameFocusedOnOpen
      submitLabels={{
        submit: messages.onboarding.continue,
        submitting: messages.goals.form.submitting,
      }}
      backAction={<WizardBackLink href={projectStepHref(locale, projectId)} />}
    />
  );
}
