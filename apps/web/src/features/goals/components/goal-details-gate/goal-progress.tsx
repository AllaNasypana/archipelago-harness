import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { ProgressBar } from '@/components/ui/progress-bar';
import { formatMessage, formatPercent, getMessages, type Locale } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { progressHint } from '../../utils/goal-view-state';

type GoalProgressProps = { locale: Locale; goal: Goal; action?: ReactNode };

export function GoalProgress({ locale, goal, action }: GoalProgressProps) {
  const text = getMessages(locale).goals.details;
  const percent = formatPercent(locale, goal.progress);
  const hint = progressHint(goal);

  return (
    <section aria-labelledby="progress-title" className="card p-6">
      <div className="section-heading-row">
        <h2 id="progress-title" className="section-title">
          {text.progressTitle}
        </h2>
        {action}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <p className="numeric text-2xl font-semibold">{percent}</p>
        <ProgressBar value={goal.progress} />
        {hint === 'locked' ? (
          <p className="hint-line">
            <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{text.progressLocked}</span>
          </p>
        ) : null}
        {hint === 'at-max' ? (
          <p className="text-sm text-muted-foreground">
            {formatMessage(text.progressAtMax, { percent })}
          </p>
        ) : null}
      </div>
    </section>
  );
}
