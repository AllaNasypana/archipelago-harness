import { TriangleAlert, X } from 'lucide-react';
import { useId, type Ref } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMessage, formatPercent, useI18n } from '@/features/i18n';
import type { ExpectedCell, PlanRow } from '../../types';
import { fieldStateOf } from '../../utils/plan-allocation';
import { ExpectedUnavailable } from './expected-unavailable';
import { GoalStateBadge } from './goal-state-badge';

const CELL = 'px-2 py-3 sm:px-4';

type PlanFormRowProps = {
  row: PlanRow;
  expected: ExpectedCell;
  onChange: (goalId: string, plannedAttention: string) => void;
  onRemove: (goalId: string) => void;
  fieldRef: Ref<HTMLInputElement>;
};

/** One Goal of the draft: its name and Project, the Planned field and Remove. */
export function PlanFormRow({ row, expected, onChange, onRemove, fieldRef }: PlanFormRowProps) {
  const { locale, messages } = useI18n();
  const text = messages.focus.plan.form;
  const refusedId = useId();
  const rangeId = useId();
  const isInvalid = fieldStateOf(row.plannedAttention) === 'invalid';
  const describedBy = [row.refusal ? refusedId : null, isInvalid ? rangeId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <tr className="data-table-skeleton-row align-top">
      <th scope="row" className={`${CELL} text-left font-normal`}>
        <span className="data-table-tags">
          <span className="font-medium wrap-anywhere">{row.name}</span>
          {row.refusal ? <GoalStateBadge state={row.refusal} /> : null}
        </span>
        <p className="data-table-meta">{row.projectName}</p>
        <p className="data-table-figures mt-0.5 sm:hidden">
          {expected.kind === 'value' ? (
            formatMessage(text.expectedLine, { percent: formatPercent(locale, expected.percent) })
          ) : (
            <ExpectedUnavailable visible={formatMessage(text.expectedLine, { percent: '—' })} />
          )}
        </p>
        {row.refusal ? (
          <p id={refusedId} className="hint-line mt-1">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
            {text.refusedGoal}
          </p>
        ) : null}
        {isInvalid ? (
          <p id={rangeId} className="mt-1 text-sm text-destructive">
            {messages.errors.planned_attention_range}
          </p>
        ) : null}
      </th>
      <td
        aria-busy={expected.kind === 'loading' || undefined}
        className={`${CELL} hidden text-muted-foreground numeric sm:table-cell`}
      >
        {expected.kind === 'value' ? (
          formatPercent(locale, expected.percent)
        ) : (
          <ExpectedUnavailable visible="—" />
        )}
      </td>
      <td className={CELL}>
        <div className="flex items-center gap-1.5">
          <Input
            ref={fieldRef}
            value={row.plannedAttention}
            onChange={(event) => onChange(row.goalId, event.target.value)}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label={formatMessage(text.plannedFor, { goal: row.name })}
            aria-invalid={isInvalid || undefined}
            aria-describedby={describedBy || undefined}
            className="w-20"
          />
          <span aria-hidden="true" className="text-sm text-muted-foreground">
            %
          </span>
        </div>
      </td>
      <td className={CELL}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={formatMessage(text.remove, { goal: row.name })}
          onClick={() => onRemove(row.goalId)}
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      </td>
    </tr>
  );
}
