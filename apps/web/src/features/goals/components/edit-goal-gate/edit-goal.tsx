'use client';

import { Banner } from '@/components/ui/banner';
import { PageHeader } from '@/components/ui/page-header';
import { useI18n } from '@/features/i18n';
import { useEditPage } from '@/hooks/use-edit-page';
import type { Goal } from '@/lib/api/get-goal';
import type { EditGoalReturnTarget } from '../../types';
import { EditGoalForm } from '../edit-goal-form';

type EditGoalProps = { goal: Goal; today: string; returnTo: EditGoalReturnTarget };

export function EditGoal({ goal, today, returnTo }: EditGoalProps) {
  const { messages } = useI18n();
  const { edit: text } = messages.goals;
  const { isStale, onStale, onSubmitStart, focus } = useEditPage(goal.version);

  return (
    <>
      <PageHeader
        backHref={returnTo.href}
        backLabel={returnTo.toList ? messages.appShell.nav.goals : goal.name}
        title={text.heading}
        subtitle={text.subtitle}
      />
      <div className="form-column">
        {isStale ? (
          <Banner tone="warning" title={text.stale.title} description={text.stale.text} />
        ) : null}
        <div className="card form-card" {...focus}>
          <EditGoalForm
            key={goal.version}
            goal={goal}
            today={today}
            returnHref={returnTo.href}
            isStale={isStale}
            onStale={onStale}
            onSubmitStart={onSubmitStart}
          />
        </div>
      </div>
    </>
  );
}
