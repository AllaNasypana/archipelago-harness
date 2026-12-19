'use client';

import { AlarmClockCheck, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { useWeeklyPlanCreate } from '../../hooks/use-weekly-plan-create';
import { PlanForm } from './plan-form';
import { WeekTabHeading } from './week-tab-heading';

type WeeklyPlanCreateProps = { title: string; week: string; eligibleGoals: EligibleGoal[] };

/** A plannable week without a plan: the Empty state, and the draft form once Create is pressed. */
export function WeeklyPlanCreate({ title, week, eligibleGoals }: WeeklyPlanCreateProps) {
  const { messages } = useI18n();
  const { empty, form } = messages.focus.plan;
  const { isOpen, createRef, open, cancel, discard, handleStored, refreshGoals } =
    useWeeklyPlanCreate();

  return (
    <>
      <WeekTabHeading
        title={title}
        badges={isOpen ? <span className="badge badge-neutral">{form.draftBadge}</span> : null}
      />
      {isOpen ? (
        <PlanForm
          week={week}
          eligibleGoals={eligibleGoals}
          onConfirmed={handleStored}
          onPlanExists={handleStored}
          onGoalsRefused={refreshGoals}
          onCancel={cancel}
          onDiscard={discard}
        />
      ) : (
        <StateBlock
          inline
          icon={AlarmClockCheck}
          tone="bg-muted text-muted-foreground"
          title={empty.title}
          text={empty.text}
          action={
            <Button ref={createRef} type="button" onClick={open}>
              <Plus aria-hidden="true" className="size-4" />
              {empty.create}
            </Button>
          }
        />
      )}
    </>
  );
}
