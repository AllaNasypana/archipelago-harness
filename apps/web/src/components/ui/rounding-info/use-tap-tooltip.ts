'use client';

import { useState } from 'react';
import { useTooltipPress } from '@/hooks/use-tooltip-press';
import type { UseTapTooltip } from './types';

/**
 * A controlled Tooltip that a press also toggles (`useTooltipPress`) and a keyboard focus opens.
 * The Tooltip also closes on a scroll, and a browser reports the scroll that brings a focused
 * button into view a frame later, so a keyboard focus opens it after that frame.
 */
export function useTapTooltip(): UseTapTooltip {
  const [open, setOpen] = useState(false);
  const { pressProps, isPressing } = useTooltipPress(open, setOpen);

  return {
    open,
    onOpenChange: setOpen,
    triggerProps: {
      ...pressProps,
      onFocus: (event) => {
        // A focus that comes with a press is left to the click.
        if (isPressing()) return;
        event.preventDefault();
        const button = event.currentTarget;
        requestAnimationFrame(() => {
          if (document.activeElement === button) setOpen(true);
        });
      },
    },
  };
}
