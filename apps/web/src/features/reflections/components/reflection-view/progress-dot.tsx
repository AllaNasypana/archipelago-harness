import type { ReactElement } from 'react';
import { cn } from '@/lib/utils/cn';

type ProgressDotProps = { part: 'start' | 'end'; cx: string; cy: string };

/** The dot of a Start, hollow, or of an End, filled, in the colour of the text around it. */
export function ProgressDot({ part, cx, cy }: ProgressDotProps): ReactElement {
  return (
    <circle
      data-part={part}
      cx={cx}
      cy={cy}
      r="5"
      strokeWidth="2"
      className={cn('stroke-current', part === 'start' ? 'fill-card' : 'fill-current')}
    />
  );
}
