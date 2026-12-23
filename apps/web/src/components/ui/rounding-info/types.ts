import type { FocusEventHandler, MouseEventHandler, PointerEventHandler } from 'react';

/** The controlled state of a Tooltip that also opens and closes on a tap or a click. */
export type UseTapTooltip = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerProps: {
    onPointerDown: PointerEventHandler;
    onFocus: FocusEventHandler;
    onClick: MouseEventHandler;
  };
};
