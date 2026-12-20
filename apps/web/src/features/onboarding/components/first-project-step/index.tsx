'use client';

import { CreateProjectForm } from '@/features/projects/client';
import { useI18n } from '@/features/i18n';
import { useFirstProjectStep } from '../../hooks/use-first-project-step';
import { WizardBackLink } from './wizard-back-link';

export function FirstProjectStep() {
  const { messages } = useI18n();
  const { handleCreated } = useFirstProjectStep();

  return (
    <CreateProjectForm
      onCreated={handleCreated}
      isNameFocusedOnOpen
      submitLabels={{
        submit: messages.onboarding.project.continue,
        submitting: messages.projects.form.submitting,
      }}
      backAction={<WizardBackLink />}
    />
  );
}
