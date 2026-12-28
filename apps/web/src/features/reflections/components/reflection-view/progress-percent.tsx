import type { ReactElement } from 'react';
import { cn } from '@/lib/utils/cn';

type ProgressPercentProps = { at: number; side: 'left' | 'right'; text: string };

/** The room of a percent, as wide as the padding of the track at each end of its scale. */
const ROOM = 48;

/**
 * A percent beside the position `at` of the scale, on a ground as large as its text. Nothing in a
 * `foreignObject` is positioned: WebKit would misplace it. Nor does WebKit resolve `h-full` there:
 * `h-6` is the height of the drawing in `ProgressTrack`.
 */
export function ProgressPercent({ at, side, text }: ProgressPercentProps): ReactElement {
  const percent = (
    <foreignObject x={`${at}%`} y="0" width={ROOM} height="100%">
      <div
        className={cn('flex h-6 items-center', side === 'left' ? 'justify-end pr-2.5' : 'pl-2.5')}
      >
        <span
          data-part="percent"
          className="bg-card text-xs whitespace-nowrap text-foreground tabular-nums"
        >
          {text}
        </span>
      </div>
    </foreignObject>
  );

  return side === 'left' ? <g transform={`translate(-${ROOM} 0)`}>{percent}</g> : percent;
}
