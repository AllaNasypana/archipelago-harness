'use client';

import { useRef, useState } from 'react';
import type { UseTapTooltip } from '../types';

/**
 * A controlled Tooltip that a press also toggles. The Tooltip closes on `pointerdown` and opens
 * on `focus` unless a press is under way, so the press records whether it was open before it
 * and the click sets the opposite; `preventDefault` keeps the Tooltip's own click from closing it.
 */
export function useTapTooltip(): UseTapTooltip {
  const [open, setOpen] = useState(false);
  const openBeforePress = useRef<boolean | null>(null);

  return {
    open,
    onOpenChange: setOpen,
    triggerProps: {
      onPointerDown: () => {
        openBeforePress.current = open;
      },
      onClick: (event) => {
        const wasOpen = openBeforePress.current ?? open;
        openBeforePress.current = null;
        event.preventDefault();
        setOpen(!wasOpen);
      },
    },
  };
}
