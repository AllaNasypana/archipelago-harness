'use client';

import { Banner } from '@/components/ui/banner';
import { EditGoalForm } from '@/features/goals/client';
import { useI18n } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { useReviewGoalStep } from '../../hooks/use-review-goal-step';
import { projectStepHref } from '../../utils/wizard-hrefs';
import { WizardBackLink } from '../wizard-back-link';

export function ReviewGoalStep({ goal, today }: { goal: Goal; today: string }) {
  const { locale, messages } = useI18n();
  const { isStale, onStale, onSubmitStart, focus, handleSaved } = useReviewGoalStep(goal);
  const { edit: text } = messages.goals;
  const backHref = projectStepHref(locale, goal.project.id, goal.id);

  return (
    <>
      {isStale ? (
        <Banner tone="warning" title={text.stale.title} description={text.stale.text} />
      ) : null}
      <div {...focus}>
        <EditGoalForm
          key={goal.version}
          goal={goal}
          today={today}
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
