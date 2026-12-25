'use client';

import { useRef, useState } from 'react';
import type { UseTapTooltip } from './types';

/**
 * A controlled Tooltip that a press also toggles. The Tooltip closes on `pointerdown` and opens
 * on `focus` unless a press is under way, so the press records whether it was open before it
 * and the click sets the opposite; `preventDefault` keeps the Tooltip's own click from closing it.
 * The Tooltip also closes on a scroll, and a browser reports the scroll that brings a focused
 * button into view a frame later, so a keyboard focus opens it after that frame.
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
      onFocus: (event) => {
        // A focus that comes with a press is left to the click.
        if (openBeforePress.current !== null) return;
        event.preventDefault();
        const button = event.currentTarget;
        requestAnimationFrame(() => {
          if (document.activeElement === button) setOpen(true);
        });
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
