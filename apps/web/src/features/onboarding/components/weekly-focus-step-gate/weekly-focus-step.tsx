'use client';

import { Calendar } from 'lucide-react';
import { PlanForm } from '@/features/focus/client';
import { formatCalendarRange, useI18n } from '@/features/i18n';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { WEEKLY_FOCUS_STEP_TITLE_ID } from '../../constants';
import { useWeeklyFocusStep } from '../../hooks/use-weekly-focus-step';
import { goalStepHref } from '../../utils/wizard-hrefs';
import { WizardBackLink } from '../wizard-back-link';

type WeeklyFocusStepProps = {
  week: { weekStart: string; weekEnd: string };
  eligibleGoals: EligibleGoal[];
  goal: EligibleGoal;
};

export function WeeklyFocusStep({ week, eligibleGoals, goal }: WeeklyFocusStepProps) {
  const { locale, messages } = useI18n();
  const text = messages.onboarding.weeklyFocus;
  const handlers = useWeeklyFocusStep();
  const [label] = text.week.split('{range}');

  return (
    <>
      <p className="-mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground">
        <Calendar aria-hidden="true" className="size-4" />
        <span>
          {label}
          <span className="numeric font-medium text-foreground">
            {formatCalendarRange(locale, week.weekStart, week.weekEnd)}
          </span>
        </span>
      </p>
      <PlanForm
        week={week.weekStart}
        eligibleGoals={eligibleGoals}
        openingGoal={goal}
        backAction={<WizardBackLink href={goalStepHref(locale, goal.projectId, goal.goalId)} />}
        submitLabel={text.confirm}
        noGoalsLeftHint={text.noGoalsLeft}
        titleId={WEEKLY_FOCUS_STEP_TITLE_ID}
        planExistsText={text.planExistsText}
        {...handlers}
      />
    </>
  );
}
