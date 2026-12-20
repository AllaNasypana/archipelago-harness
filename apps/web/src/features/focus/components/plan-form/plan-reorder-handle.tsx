import type { DraggableSyntheticListeners } from '@dnd-kit/core';
import { GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMessage, useI18n } from '@/features/i18n';
import type { PlanReorderHandlers } from '../../types';

type PlanReorderHandleProps = {
  goalName: string;
  helpId: string;
  isPickedUp: boolean;
  isDisabled: boolean;
  keepFocus: boolean;
  handlerProps: PlanReorderHandlers;
  dragListeners: DraggableSyntheticListeners;
  handleRef: (node: HTMLButtonElement | null) => void;
};

/** The button that picks a row up for the keyboard and starts its pointer drag (AC-1, AC-2). */
export function PlanReorderHandle({
  goalName,
  helpId,
  isPickedUp,
  isDisabled,
  keepFocus,
  handlerProps,
  dragListeners,
  handleRef,
}: PlanReorderHandleProps) {
  const { messages } = useI18n();

  return (
    <Button
      ref={handleRef}
      type="button"
      variant="grip"
      size="icon"
      className="mt-0.5"
      keepFocus={keepFocus}
      disabled={isDisabled}
      aria-label={formatMessage(messages.focus.plan.form.reorder, { goal: goalName })}
      aria-describedby={helpId}
      aria-pressed={isPickedUp ? 'true' : undefined}
      {...dragListeners}
      {...handlerProps}
    >
      <GripVertical aria-hidden="true" className="size-4" />
    </Button>
  );
}
