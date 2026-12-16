import { formatPercent, useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

/** The live Total of the valid Planned values, red when the plan is over 100% (AC-2). */
export function PlanTotal({ total, isOver }: { total: number; isOver: boolean }) {
  const { locale, messages } = useI18n();

  return (
    <p role="status" className="text-sm whitespace-nowrap sm:pt-7 sm:text-right">
      {messages.focus.plan.form.totalLabel}{' '}
      <span className={cn('numeric text-base font-semibold', isOver && 'text-destructive')}>
        {formatPercent(locale, total)}
      </span>
    </p>
  );
}
