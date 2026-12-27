'use client';

import type { ReactElement } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useOpenDay } from '../../hooks/use-open-day';
import type { WeekChartView } from '../../types';
import { WeekChartDrawing } from './week-chart-drawing';
import { WeekDay } from './week-day';

type WeekChartProps = { view: WeekChartView };

/**
 * The seven days behind the drawing, which takes no pointer events. The height is reserved here:
 * Recharts draws nothing on the server.
 */
export function WeekChart({ view }: WeekChartProps): ReactElement {
  const { openDay, setDayOpen } = useOpenDay();

  return (
    <TooltipProvider delayDuration={0}>
      <div className="relative h-60">
        {/* Over the plot: the drawing's top margin, axis width and plot height. */}
        <div className="absolute top-2 right-0 left-12 grid h-52 grid-cols-7">
          {view.days.map((day, index) => (
            <WeekDay
              key={day.date}
              day={day}
              totalLabel={view.totalLabel}
              open={openDay === index}
              onOpenChange={(open) => setDayOpen(index, open)}
            />
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none relative">
          <WeekChartDrawing view={view} />
        </div>
      </div>
    </TooltipProvider>
  );
}
