import { TriangleAlert } from 'lucide-react';
import { formatDateTime, getMessages, type Locale } from '@/features/i18n';
import type { WeeklyPlanRead } from '@/lib/api/get-weekly-plan';
import { planGoalState } from '../../utils/plan-goal-state';
import { PlanTable } from './plan-table';

type WeeklyPlanViewProps = { read: WeeklyPlanRead; locale: Locale };

/** The read-only Current version of a week's plan: confirmation time, table, inactive-Goal hint. */
export function WeeklyPlanView({ read, locale }: WeeklyPlanViewProps) {
  const { plan, timeZone } = read;
  const text = getMessages(locale).focus.plan;
  if (!plan) return null;

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {text.confirmed}{' '}
        <time dateTime={plan.confirmedAt} className="numeric">
          {formatDateTime(locale, plan.confirmedAt, timeZone)}
        </time>
        {plan.version > 1 ? ` · ${text.originalKept}` : null}
      </p>
      <PlanTable plan={plan} locale={locale} />
      {plan.goals.some((goal) => planGoalState(goal) !== null) ? (
        <p className="hint-line">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
          {text.inactiveHint}
        </p>
      ) : null}
    </>
  );
}
