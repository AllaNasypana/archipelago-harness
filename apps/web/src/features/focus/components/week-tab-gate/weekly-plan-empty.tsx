import { CalendarX } from 'lucide-react';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

/** A week that can take no plan and has none: a read-only block, no action (AC-4). */
export function WeeklyPlanEmpty({ locale }: { locale: Locale }) {
  const { noPlan } = getMessages(locale).focus.plan;

  return (
    <StateBlock
      inline
      icon={CalendarX}
      tone="bg-muted text-muted-foreground"
      title={noPlan.title}
      text={noPlan.text}
    />
  );
}
