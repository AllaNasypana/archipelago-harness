import type { ReactElement } from 'react';
import type { BarShapeProps } from 'recharts';

/**
 * One Goal's part of a day's bar, with a 2px gap below the one above it. A custom shape also gets
 * the cells without time, which draw nothing. From a 960px viewport on, the bar is 40px wide, not
 * the 24px of the chart's `barSize`, and moves half of the difference left to stay centred.
 */
export function WeekChartSegment({
  x,
  y,
  width,
  height,
  fill,
}: BarShapeProps): ReactElement | null {
  return height > 2 ? (
    <rect
      x={x}
      y={y + 2}
      width={width}
      height={height - 2}
      fill={fill}
      className="min-[960px]:w-10 min-[960px]:-translate-x-2"
    />
  ) : null;
}
