'use client';

import { useSortable } from '@dnd-kit/sortable';
import { useEffect, useId, useRef } from 'react';
import { useI18n } from '@/features/i18n';
import type { PlanRow } from '../types';

/**
 * The ids, the drag binding, the row's own translate and the warning of one plan row (AC-1).
 * The translate is a per-frame pixel value no class can hold, so it is written to the row node,
 * not to `style`. The warning: a retained inactive Goal, else a refused one (US-06-07-web AC-4,
 * AC-6), worded for edit or create; `null` for an eligible Goal.
 */
export function usePlanFormRow(
  row: PlanRow,
  isEdit: boolean,
  isDisabled: boolean,
  registerHandle: (node: HTMLButtonElement | null) => void,
) {
  const { messages } = useI18n();
  const { form, editForm } = messages.focus.plan;
  const refusedId = useId();
  const rangeId = useId();
  const rowNode = useRef<HTMLTableRowElement | null>(null);
  const { setNodeRef, setActivatorNodeRef, listeners, transform } = useSortable({
    id: row.goalId,
    disabled: isDisabled,
    transition: null,
  });
  const offsetY = transform ? Math.round(transform.y) : 0;

  useEffect(() => {
    if (rowNode.current) {
      rowNode.current.style.transform = offsetY === 0 ? '' : `translate3d(0, ${offsetY}px, 0)`;
    }
  }, [offsetY]);

  function rowRef(node: HTMLTableRowElement | null) {
    rowNode.current = node;
    setNodeRef(node);
  }

  function handleRef(node: HTMLButtonElement | null) {
    setActivatorNodeRef(node);
    registerHandle(node);
  }

  const refusedText = isEdit ? editForm.refusedGoal : form.refusedGoal;
  const warning = row.refusal ? refusedText : row.retained ? editForm.retainedGoal : null;

  return { refusedId, rangeId, rowRef, handleRef, dragListeners: listeners, warning };
}
