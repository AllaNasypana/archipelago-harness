'use client';

import { AlarmClockCheck, Copy, Eraser, Plus } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { formatCalendarRange, formatInteger, formatMessage, useI18n } from '@/features/i18n';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { useWeeklyPlanCreate } from '../../hooks/use-weekly-plan-create';
import type { CarryForward } from '../../types';
import { WeekLoadError } from '../week-load-error';
import { PlanForm } from '../plan-form';
import { WeekTabHeading } from './week-tab-heading';

type WeeklyPlanCreateProps = {
  title: string;
  week: string;
  eligibleGoals: EligibleGoal[];
  carry: CarryForward | null;
};

/**
 * A plannable week without a plan: the Empty state, the draft form once Create is pressed, and
 * the draft carried from the preceding week's plan (US-06-09-web AC-1 to AC-4).
 */
export function WeeklyPlanCreate({ title, week, eligibleGoals, carry }: WeeklyPlanCreateProps) {
  const { locale, messages } = useI18n();
  const { empty, form, carried: carriedText } = messages.focus.plan;
  const {
    block,
    latest,
    isOpen,
    draftKey,
    isSaving,
    setSaving,
    setDirty,
    createRef,
    open,
    carryForward,
    startEmpty,
    cancel,
    discard,
    handleStored,
    refreshGoals,
  } = useWeeklyPlanCreate(carry);

  if (block.kind === 'failed') {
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
        badges={isOpen ? <span className="badge badge-neutral">{form.draftBadge}</span> : null}
        action={
          block.kind === 'carried' ? (
            <Button
              type="button"
              variant="outline"
              className="w-full xs:w-auto"
              keepFocus
              disabled={isSaving}
              onClick={startEmpty}
            >
              <Eraser aria-hidden="true" className="size-4" />
              {carriedText.startEmpty}
            </Button>
          ) : null
        }
      />
      {block.kind === 'carried' ? (
        <Banner
          title={formatMessage(carriedText.title, {
            week: formatCalendarRange(locale, block.baseline.weekStart, block.baseline.weekEnd),
            version: formatInteger(locale, block.baseline.version),
          })}
          description={carriedText.text}
        />
      ) : null}
      {block.kind === 'create' || block.kind === 'carried' ? (
        <PlanForm
          key={draftKey}
          week={week}
          eligibleGoals={eligibleGoals}
          opening={block.kind === 'carried' ? block.baseline.goals : undefined}
          isPageOpened={block.kind === 'carried' && block.isPageOpened}
          onSavingChange={setSaving}
          onDirtyChange={setDirty}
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
            <div className="inline-row justify-center">
              <Button ref={createRef} type="button" className="w-full xs:w-auto" onClick={open}>
                <Plus aria-hidden="true" className="size-4" />
                {empty.create}
              </Button>
              {latest?.carried ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full xs:w-auto"
                  onClick={carryForward}
                >
                  <Copy aria-hidden="true" className="size-4" />
                  {empty.carryForward}
                </Button>
              ) : null}
            </div>
          }
        />
      )}
    </>
  );
}
