'use client';

import * as Tooltip from '@radix-ui/react-tooltip';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export const TooltipProvider = Tooltip.Provider;
export const TooltipRoot = Tooltip.Root;
export const TooltipTrigger = Tooltip.Trigger;

/** Opens on hover and keyboard focus; Escape dismisses it. */
export function TooltipContent({
  className,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof Tooltip.Content>) {
  return (
    <Tooltip.Portal>
      <Tooltip.Content
        sideOffset={sideOffset}
        className={cn('z-50 rounded-md bg-foreground px-2 py-1 text-xs text-background', className)}
        {...props}
      />
    </Tooltip.Portal>
  );
}
