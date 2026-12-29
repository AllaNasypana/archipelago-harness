import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { TooltipContent, TooltipRoot, TooltipTrigger } from '@/components/ui/tooltip';
import { useTooltipPress } from '@/hooks/use-tooltip-press';
import { cn } from '@/lib/utils/cn';
import { popoverSurface } from '@/styles/popover-surface';
import type { WeekChartDay } from '../../types';
import { SeriesDot } from './series-dot';

type WeekDayProps = {
  day: WeekChartDay;
  totalLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** The control over one day's bar and the card with its times. Focus alone opens nothing. */
export function WeekDay({ day, totalLabel, open, onOpenChange }: WeekDayProps): ReactElement {
  const { pressProps } = useTooltipPress(open, onOpenChange);

  return (
    <TooltipRoot open={open} onOpenChange={onOpenChange}>
      <TooltipTrigger asChild {...pressProps} onFocus={(event) => event.preventDefault()}>
        <Button
          type="button"
          variant="ghost"
          className="h-full w-full px-0"
          aria-label={day.name}
        />
      </TooltipTrigger>
      <TooltipContent
        collisionPadding={8}
        className={cn(
          popoverSurface,
          'flex max-h-(--radix-tooltip-content-available-height) w-48 flex-col gap-1 overflow-y-auto overscroll-contain px-3 py-0 text-sm sm:w-56',
        )}
      >
        <p className="sticky top-0 bg-card pt-3 font-medium">{day.title}</p>
        {day.rows.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {day.rows.map((row) => (
              <li key={row.series} className="flex items-baseline gap-2">
                <SeriesDot color={row.color} />
                <span className="min-w-0 grow wrap-anywhere">{row.label}</span>
                <span className="shrink-0 whitespace-nowrap tabular-nums">{row.time}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="split-row sticky bottom-0 mt-1 border-t border-border bg-card pt-1 pb-3 font-medium">
          <span>{totalLabel}</span>
          <span className="tabular-nums">{day.total}</span>
        </p>
      </TooltipContent>
    </TooltipRoot>
  );
}
