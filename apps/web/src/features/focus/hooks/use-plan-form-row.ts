'use client';

import { useSortable } from '@dnd-kit/sortable';
import { useEffect, useId, useRef } from 'react';

/**
 * The ids, the drag binding and the row's own translate of one plan row (AC-1). The translate
 * is a per-frame pixel value no class can hold, so it is written to the row node, not to `style`.
 */
export function usePlanFormRow(
  goalId: string,
  isDisabled: boolean,
  registerHandle: (node: HTMLButtonElement | null) => void,
) {
  const refusedId = useId();
  const rangeId = useId();
  const rowNode = useRef<HTMLTableRowElement | null>(null);
  const { setNodeRef, setActivatorNodeRef, listeners, transform } = useSortable({
    id: goalId,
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

  return { refusedId, rangeId, rowRef, handleRef, dragListeners: listeners };
}
