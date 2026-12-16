import { X } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMessage, useI18n } from '@/features/i18n';
import type { PlanRow } from '../../types';

const CELL = 'px-2 py-3 sm:px-4';

type PlanFormRowProps = {
  row: PlanRow;
  onChange: (goalId: string, plannedAttention: string) => void;
  onRemove: (goalId: string) => void;
  fieldRef: Ref<HTMLInputElement>;
};

/** One Goal of the draft: its name and Project, the Planned field and Remove. */
export function PlanFormRow({ row, onChange, onRemove, fieldRef }: PlanFormRowProps) {
  const { messages } = useI18n();
  const text = messages.focus.plan.form;

  return (
    <tr className="data-table-skeleton-row align-top">
      <th scope="row" className={`${CELL} text-left font-normal`}>
        <span className="font-medium wrap-anywhere">{row.name}</span>
        <p className="data-table-meta">{row.projectName}</p>
      </th>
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
