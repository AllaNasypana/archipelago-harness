import { ArrowRight, History } from 'lucide-react';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import { WeekMarkedLink } from '../week-marked-link';

type HistoryEmptyProps = { locale: Locale; planHref: string | null };

/** A week without a confirmed plan; a past week has no link to the Plan tab (AC-4, AC-5). */
export function HistoryEmpty({ locale, planHref }: HistoryEmptyProps) {
  const messages = getMessages(locale).focus;
  const { noPlan } = messages.history;

  return (
    <StateBlock
      inline
      icon={History}
      tone="bg-muted text-muted-foreground"
      title={messages.plan.noPlan.title}
      text={planHref ? noPlan.text : noPlan.pastText}
      action={
        planHref ? (
          <WeekMarkedLink href={planHref} mark="tab" className="icon-link">
            {noPlan.goToPlan}
            <ArrowRight aria-hidden="true" />
          </WeekMarkedLink>
        ) : null
      }
    />
  );
}
