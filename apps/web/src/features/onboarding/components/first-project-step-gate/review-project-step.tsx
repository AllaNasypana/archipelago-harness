'use client';

import { Banner } from '@/components/ui/banner';
import { useI18n } from '@/features/i18n';
import { EditProjectForm } from '@/features/projects/client';
import type { Project } from '@/lib/api/get-project';
import { useReviewProjectStep } from '../../hooks/use-review-project-step';
import { welcomeHref } from '../../utils/wizard-hrefs';
import { WizardBackLink } from '../wizard-back-link';

/** `goalId` is the saved Goal of a step 2 that went back: every way forward keeps it. */
export function ReviewProjectStep({ project, goalId }: { project: Project; goalId?: string }) {
  const { locale, messages } = useI18n();
  const { isStale, onStale, onSubmitStart, focus, handleSaved } = useReviewProjectStep(
    project,
    goalId,
  );
  const { edit: text } = messages.projects;
  const backHref = welcomeHref(locale, project.id, goalId);

  return (
    <>
      {isStale ? (
        <Banner tone="warning" title={text.stale.title} description={text.stale.text} />
      ) : null}
      <div {...focus}>
        <EditProjectForm
          key={project.version}
          project={project}
          returnHref={backHref}
          isStale={isStale}
          onStale={onStale}
          onSubmitStart={onSubmitStart}
          onSaved={handleSaved}
          archivedHref={`/${locale}/dashboard`}
          backAction={<WizardBackLink href={backHref} />}
          submitLabels={{
            submit: messages.onboarding.saveAndContinue,
            submitting: text.submitting,
          }}
        />
      </div>
    </>
  );
}
