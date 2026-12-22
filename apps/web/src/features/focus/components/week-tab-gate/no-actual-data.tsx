import { ArrowRight, ChartNoAxesColumn } from 'lucide-react';
import Link from 'next/link';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

type NoActualDataProps = { locale: Locale; isCurrent: boolean };

/** A week with a plan and no recorded time: nothing to compare, never 0% (AC-5). */
export function NoActualData({ locale, isCurrent }: NoActualDataProps) {
  const text = getMessages(locale).focus.comparison;

  return (
    <StateBlock
      inline
      icon={ChartNoAxesColumn}
      tone="bg-muted text-muted-foreground"
      title={text.noActual.title}
      text={text.noActual.text}
      action={
        isCurrent ? (
          <Link href={`/${locale}/contributions`} className="icon-link">
            {text.goToContributions}
            <ArrowRight aria-hidden="true" />
          </Link>
        ) : null
      }
    />
  );
}
