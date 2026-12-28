import type { ReactElement } from 'react';
import { PROGRESS_GUIDES, PROGRESS_TONES } from '../../constants';
import type { ProgressRow } from '../../types';
import { ProgressDot } from './progress-dot';
import { ProgressPercent } from './progress-percent';

type ProgressTrackProps = { row: ProgressRow };

/**
 * One row on the scale from 0% to 100%: Start, End and the line between them, or one dot for equal
 * values. Painted in document order; decorative, the cell says the values.
 */
export function ProgressTrack({ row }: ProgressTrackProps): ReactElement {
  const { start, end, startText, endText, direction } = row;
  const hasChange = direction !== 'same';

  return (
    <div aria-hidden="true" className="px-12">
      <svg className="block h-6 w-full overflow-visible">
        <line data-part="scale" x1="0%" x2="100%" y1="50%" y2="50%" className="stroke-border" />
        {PROGRESS_GUIDES.map((guide) => (
          <line
            key={guide}
            data-part="guide"
            x1={`${guide}%`}
            x2={`${guide}%`}
            y1="0"
            y2="100%"
            strokeDasharray="2 2"
            className="stroke-border"
          />
        ))}
        {hasChange && (
          <ProgressPercent at={start} side={start < end ? 'left' : 'right'} text={startText} />
        )}
        <ProgressPercent at={end} side={end < start ? 'left' : 'right'} text={endText} />
        <g className={PROGRESS_TONES[direction]}>
          {hasChange && (
            <>
              <line
                data-part="line"
                x1={`${start}%`}
                x2={`${end}%`}
                y1="50%"
                y2="50%"
                strokeWidth="2"
                className="stroke-current"
              />
              <ProgressDot part="start" cx={`${start}%`} cy="50%" />
            </>
          )}
          <ProgressDot part="end" cx={`${end}%`} cy="50%" />
        </g>
      </svg>
    </div>
  );
}
