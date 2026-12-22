'use client';

import { CreateProjectForm } from '@/features/projects/client';
import { useI18n } from '@/features/i18n';
import { useFirstProjectStep } from '../../hooks/use-first-project-step';
import { welcomeHref } from '../../utils/wizard-hrefs';
import { WizardBackLink } from '../wizard-back-link';

export function FirstProjectStep() {
  const { locale, messages } = useI18n();
  const { handleCreated } = useFirstProjectStep();

  return (
    <CreateProjectForm
      onCreated={handleCreated}
      isNameFocusedOnOpen
      submitLabels={{
        submit: messages.onboarding.continue,
        submitting: messages.projects.form.submitting,
      }}
      backAction={<WizardBackLink href={welcomeHref(locale)} />}
    />
  );
}
