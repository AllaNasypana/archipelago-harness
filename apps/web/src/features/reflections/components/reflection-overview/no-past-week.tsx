import { CalendarClock } from 'lucide-react';
import { StateBlock } from '@/components/ui/state-block';
import { formatCalendarDate, formatMessage, useI18n } from '@/features/i18n';

/** The first week of use: when it ends, and no action. */
export function NoPastWeek({ firstWeekEnd }: { firstWeekEnd: string }) {
  const { locale, messages } = useI18n();
  const { empty } = messages.reflections.overview;

  return (
    <StateBlock
      icon={CalendarClock}
      tone="bg-muted text-muted-foreground"
      title={empty.title}
      text={formatMessage(empty.text, { date: formatCalendarDate(locale, firstWeekEnd) })}
    />
  );
}
