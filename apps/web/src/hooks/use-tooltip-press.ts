'use client';

import { useRef, type MouseEvent } from 'react';

/**
 * A press toggles a controlled Tooltip. The Tooltip closes on `pointerdown`, so the press records
 * whether it was open before it and the click sets the opposite; `preventDefault` keeps the
 * Tooltip's own click from closing it. A key press has no `pointerdown` and toggles what is shown.
 */
export function useTooltipPress(open: boolean, onOpenChange: (open: boolean) => void) {
  const openBeforePress = useRef<boolean | null>(null);

  return {
    pressProps: {
      onPointerDown: () => {
        openBeforePress.current = open;
      },
      onClick: (event: MouseEvent) => {
        const wasOpen = openBeforePress.current ?? open;
        openBeforePress.current = null;
        event.preventDefault();
        onOpenChange(!wasOpen);
      },
    },
    isPressing: () => openBeforePress.current !== null,
  };
}
