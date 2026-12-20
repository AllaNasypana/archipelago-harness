import { ArrowRight, ChartNoAxesColumn, History } from 'lucide-react';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import { WeekMarkedLink } from '../week-marked-link';

type NoPlanBlockProps = {
  locale: Locale;
  tab: 'history' | 'comparison';
  planHref: string | null;
};

/** A week without a confirmed plan; a past week has no link to the Plan tab. */
export function NoPlanBlock({ locale, tab, planHref }: NoPlanBlockProps) {
  const messages = getMessages(locale).focus;
  const { noPlan } = messages.history;
  const linkedText = tab === 'history' ? noPlan.text : messages.comparison.noPlanText;

  return (
    <StateBlock
      inline
      icon={tab === 'history' ? History : ChartNoAxesColumn}
      tone="bg-muted text-muted-foreground"
      title={messages.plan.noPlan.title}
      text={planHref ? linkedText : noPlan.pastText}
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
