import { formatInteger, formatMessage, useI18n } from '@/features/i18n';
import type { PlanReorderLine as Line } from '../../types';
import { PlanNoticeLine } from './plan-notice-line';

type PlanReorderLineProps = {
  line: Line | null;
  count: number;
  nameOf: (goalId: string) => string;
};

const TEXT = {
  moving: 'reorderMoving',
  dropped: 'reorderDropped',
  cancelled: 'reorderCancelled',
} as const;

/** The live region under the table: the one place a pick-up, a move or a drop is announced. */
export function PlanReorderLine({ line, count, nameOf }: PlanReorderLineProps) {
  const { locale, messages } = useI18n();

  return (
    <div role="status" className="empty:-mt-5">
      {line ? (
        <PlanNoticeLine tone="neutral">
          {formatMessage(messages.focus.plan.form[TEXT[line.kind]], {
            goal: nameOf(line.goalId),
            position: formatInteger(locale, line.position),
            count: formatInteger(locale, count),
          })}
        </PlanNoticeLine>
      ) : null}
    </div>
  );
}
