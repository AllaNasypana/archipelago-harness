'use client';

import type { ReactNode } from 'react';
import { formatInteger, formatMessage, useI18n } from '@/features/i18n';
import type { PlanVersion } from '@/lib/api/get-weekly-plan';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { useWeeklyPlanEdit } from '../../hooks/use-weekly-plan-edit';
import { WeekLoadError } from '../week-load-error';
import { EditPlanButton } from './edit-plan-button';
import { PlanForm } from '../plan-form';
import { WeekTabHeading } from './week-tab-heading';

type WeeklyPlanEditProps = {
  title: string;
  week: string;
  plan: PlanVersion;
  eligibleGoals: EligibleGoal[] | null;
  badges: ReactNode;
  view: ReactNode;
};

/** A confirmed plan: its read view, and the plan form once Edit Plan is pressed (AC-1 to AC-7). */
export function WeeklyPlanEdit({
  title,
  week,
  plan,
  eligibleGoals,
  badges,
  view,
}: WeeklyPlanEditProps) {
  const { locale, messages } = useI18n();
  const { edit: editText, editForm } = messages.focus.plan;
  const { opened, goals, editRef, edit, open, cancel, discard, refreshGoals } = useWeeklyPlanEdit(
    plan,
    eligibleGoals,
  );

  if (!opened) {
    if (!eligibleGoals) {
      return (
        <>
          <WeekTabHeading title={title} />
          <WeekLoadError />
        </>
      );
    }
    return (
      <>
        <WeekTabHeading
          title={title}
          badges={badges}
          action={<EditPlanButton ref={editRef} label={editText} onClick={open} />}
        />
        {view}
      </>
    );
  }

  const versions = {
    version: formatInteger(locale, opened.version),
    next: formatInteger(locale, opened.version + 1),
  };
  return (
    <>
      <WeekTabHeading
        title={title}
        badges={
          <span className="badge badge-neutral">{formatMessage(editForm.badge, versions)}</span>
        }
      />
      <p className="text-sm text-muted-foreground">{formatMessage(editForm.line, versions)}</p>
      <PlanForm
        week={week}
        eligibleGoals={goals ?? []}
        onGoalsRefused={refreshGoals}
        onCancel={cancel}
        onDiscard={discard}
        edit={edit}
      />
    </>
  );
}
