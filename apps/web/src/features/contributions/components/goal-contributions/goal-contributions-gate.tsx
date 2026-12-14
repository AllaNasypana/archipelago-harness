import type { ReactElement } from 'react';
import { requireGoal, requireToday } from '@/features/goals';
import { resolveLocale } from '@/features/i18n';
import { goalAddState } from '../../utils/goal-add-state';
import { toGoalContributionForm } from '../../utils/to-goal-contribution-form';
import { AddContributionTrigger } from '../add-contribution-trigger';
import { DeleteContribution } from '../delete-contribution';
import { EditContribution } from '../edit-contribution';
import { GoalContributionDialog } from './goal-contribution-dialog';
import { GoalContributionLocked } from './goal-contribution-locked';
import { GoalContributionsView } from './goal-contributions-view';

/** Reads the Goal and the api's today on the server; the view reads the rest in the browser (ADR-019). */
export async function GoalContributionsGate({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<ReactElement> {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const [goal, today] = await Promise.all([requireGoal(locale, id), requireToday(locale)]);
  const state = goal ? goalAddState(goal, today) : 'none';
  const latest = { goalId: id, to: today ?? '' };

  return (
    <>
      <EditContribution today={today} latest={latest}>
        <DeleteContribution latest={latest}>
          <GoalContributionsView
            goalId={id}
            projectId={goal?.project.id ?? null}
            today={today}
            action={
              state === 'add' ? (
                <AddContributionTrigger variant="outline" className="w-full xs:w-auto" />
              ) : null
            }
            notice={state === 'completed' ? <GoalContributionLocked /> : null}
          />
        </DeleteContribution>
      </EditContribution>
      <GoalContributionDialog form={toGoalContributionForm(goal, today)} />
    </>
  );
}
