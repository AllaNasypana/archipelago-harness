import type { ReactNode } from 'react';
import { formatMessage, formatPercent, formatPlural, useI18n } from '@/features/i18n';
import { MAX_PLANNED_ATTENTION, MIN_PLANNED_ATTENTION } from '../../constants';
import type { PlanStatus } from '../../types';
import { PlanFormHint } from './plan-form-hint';
import { PlanNoticeLine } from './plan-notice-line';

/** The one line that says what blocks or qualifies the plan; its region stays mounted (AC-2). */
export function PlanStatusLine({ status, isEdit }: { status: PlanStatus; isEdit: boolean }) {
  const { locale, messages } = useI18n();
  const { form, editForm } = messages.focus.plan;
  const text = isEdit ? { ...form.status, ...editForm.status } : form.status;
  const max = formatPercent(locale, MAX_PLANNED_ATTENTION);

  return <div role="status">{line()}</div>;

  function line(): ReactNode {
    switch (status.kind) {
      case 'no_goals':
        return (
          <PlanFormHint>
            {formatMessage(text.noGoals, {
              min: formatPercent(locale, MIN_PLANNED_ATTENTION),
              max,
            })}
          </PlanFormHint>
        );
      case 'missing':
        return <PlanFormHint>{text.missing}</PlanFormHint>;
      case 'over':
        return (
          <PlanNoticeLine tone="destructive">
            {formatMessage(text.over, { percent: formatPercent(locale, status.total), max })}
          </PlanNoticeLine>
        );
      case 'refused':
      case 'needs_review':
        return (
          <PlanNoticeLine tone="warning">
            {status.kind === 'refused'
              ? formatPlural(locale, text.refused, status.count)
              : formatMessage(text.needsReview, {
                  percent: formatPercent(locale, status.unallocated),
                })}
          </PlanNoticeLine>
        );
      case 'full':
        return <PlanNoticeLine tone="success">{text.full}</PlanNoticeLine>;
    }
  }
}
