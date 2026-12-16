import { AlarmClockCheck, CalendarX, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

type WeeklyPlanEmptyProps = { canPlan: boolean; locale: Locale };

/** A week without a plan: Empty with Create when it can be planned, else no action (AC-4). */
export function WeeklyPlanEmpty({ canPlan, locale }: WeeklyPlanEmptyProps) {
  const { empty, noPlan } = getMessages(locale).focus.plan;

  return canPlan ? (
    <StateBlock
      inline
      icon={AlarmClockCheck}
      tone="bg-muted text-muted-foreground"
      title={empty.title}
      text={empty.text}
      action={
        <Button type="button">
          <Plus aria-hidden="true" className="size-4" />
          {empty.create}
        </Button>
      }
    />
  ) : (
    <StateBlock
      inline
      icon={CalendarX}
      tone="bg-muted text-muted-foreground"
      title={noPlan.title}
      text={noPlan.text}
    />
  );
}
