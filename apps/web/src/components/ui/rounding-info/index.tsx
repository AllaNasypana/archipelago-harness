'use client';

import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  TooltipContent,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useI18n } from '@/features/i18n';
import { useTapTooltip } from './use-tap-tooltip';

/** The info button beside the Total: the rounding explanation on hover, focus and tap (AC-4). */
export function RoundingInfo() {
  const { messages } = useI18n();
  const text = messages.focus.comparison;
  const { open, onOpenChange, triggerProps } = useTapTooltip();

  return (
    <TooltipProvider>
      <TooltipRoot open={open} onOpenChange={onOpenChange}>
        <TooltipTrigger asChild {...triggerProps}>
          <Button type="button" variant="ghost" size="icon" aria-label={text.aboutRounding}>
            <Info aria-hidden="true" className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent className="max-w-56">{text.rounding}</TooltipContent>
      </TooltipRoot>
    </TooltipProvider>
  );
}
