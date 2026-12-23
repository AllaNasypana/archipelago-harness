import { TriangleAlert, X } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMessage, formatPercent, useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { usePlanFormRow } from '../../hooks/use-plan-form-row';
import type { ExpectedCell, PlanReorderHandlers, PlanRow } from '../../types';
import { fieldStateOf } from '../../utils/plan-allocation';
import { ExpectedUnavailable } from './expected-unavailable';
import { GoalStateBadge } from '@/components/ui/goal-state-badge';
import { PlanReorderHandle } from './plan-reorder-handle';

const CELL = 'px-2 py-3 sm:px-4';

type PlanFormRowProps = {
  row: PlanRow;
  expected: ExpectedCell;
  onChange: (goalId: string, plannedAttention: string) => void;
  onRemove: (goalId: string) => void;
  fieldRef: Ref<HTMLInputElement>;
  isPickedUp: boolean;
  isSaving: boolean;
  /** Edit mode, for the wording of the refused Goal (US-06-07-web AC-4, AC-6). */
  isEdit: boolean;
  /** A conflict: the draft is kept but cannot change (US-06-07-web AC-5). */
  isLocked: boolean;
  rowCount: number;
  helpId: string;
  handlerProps: PlanReorderHandlers;
  registerHandle: (node: HTMLButtonElement | null) => void;
};

/** One Goal of the draft: its reorder handle, name and Project, the Planned field and Remove. */
export function PlanFormRow({
  row,
  expected,
  onChange,
  onRemove,
  fieldRef,
  isPickedUp,
  isSaving,
  isEdit,
  isLocked,
  rowCount,
  helpId,
  handlerProps,
  registerHandle,
}: PlanFormRowProps) {
  const { locale, messages } = useI18n();
  const text = messages.focus.plan.form;
  const state = row.refusal ?? row.retained ?? null;
  const isDisabled = rowCount < 2 || isSaving || isLocked;
  const { refusedId, rangeId, rowRef, handleRef, dragListeners, warning } = usePlanFormRow(
    row,
    isEdit,
    isDisabled,
    registerHandle,
  );
  const isInvalid = fieldStateOf(row.plannedAttention) === 'invalid';
  const describedBy = [warning ? refusedId : null, isInvalid ? rangeId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <tr
      ref={rowRef}
      role="row"
      className={cn(
        'data-table-skeleton-row align-top max-[400px]:grid max-[400px]:grid-cols-[auto_minmax(0,1fr)_auto]',
        isPickedUp && 'bg-primary-soft shadow-md',
      )}
    >
      <td role="cell" className="py-3 pl-2">
        <PlanReorderHandle
          goalName={row.name}
          helpId={helpId}
          isPickedUp={isPickedUp}
          isDisabled={isDisabled}
          keepFocus={isSaving && rowCount > 1}
          handlerProps={handlerProps}
          dragListeners={dragListeners}
          handleRef={handleRef}
        />
      </td>
      <th role="rowheader" scope="row" className={`${CELL} text-left font-normal`}>
        <span className="data-table-tags">
          <span className="font-medium wrap-anywhere">{row.name}</span>
          {state ? <GoalStateBadge state={state} /> : null}
        </span>
        <p className="data-table-meta">{row.projectName}</p>
        <p className="data-table-figures mt-0.5 sm:hidden">
          {expected.kind === 'value' ? (
            formatMessage(text.expectedLine, { percent: formatPercent(locale, expected.percent) })
          ) : (
            <ExpectedUnavailable visible={formatMessage(text.expectedLine, { percent: '—' })} />
          )}
        </p>
        {warning ? (
          <p id={refusedId} className="hint-line mt-1">
            <TriangleAlert aria-hidden="true" className="line-icon text-warning" />
            {warning}
          </p>
        ) : null}
        {isInvalid ? (
          <p id={rangeId} className="mt-1 text-sm text-destructive">
            {messages.errors.planned_attention_range}
          </p>
        ) : null}
      </th>
      <td
        role="cell"
        aria-busy={expected.kind === 'loading' || undefined}
        className={`${CELL} hidden text-muted-foreground numeric sm:table-cell`}
      >
        {expected.kind === 'value' ? (
          formatPercent(locale, expected.percent)
        ) : (
          <ExpectedUnavailable visible="—" />
        )}
      </td>
      <td
        role="cell"
        className={`${CELL} max-[400px]:col-start-2 max-[400px]:row-start-2 max-[400px]:pt-0`}
      >
        <div className="flex items-center gap-1 max-[400px]:flex-col max-[400px]:items-start sm:gap-1.5">
          <span aria-hidden="true" className="text-xs text-muted-foreground min-[400px]:hidden">
            {text.planned}
          </span>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <Input
              ref={fieldRef}
              value={row.plannedAttention}
              onChange={(event) => onChange(row.goalId, event.target.value)}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label={formatMessage(text.plannedFor, { goal: row.name })}
              readOnly={isSaving}
              disabled={isLocked}
              aria-invalid={isInvalid || undefined}
              aria-describedby={describedBy || undefined}
              className="w-12 px-1.5 text-center tabular-nums sm:w-20 sm:px-3"
            />
            <span aria-hidden="true" className="text-sm text-muted-foreground">
              %
            </span>
          </div>
        </div>
      </td>
      <td role="cell" className={`${CELL} max-[400px]:col-start-3 max-[400px]:row-start-1`}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={formatMessage(text.remove, { goal: row.name })}
          keepFocus={isSaving}
          disabled={isSaving || isLocked}
          onClick={() => onRemove(row.goalId)}
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      </td>
    </tr>
  );
}
