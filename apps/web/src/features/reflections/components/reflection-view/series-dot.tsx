import type { ReactElement } from 'react';
import { cn } from '@/lib/utils/cn';
import { SERIES_COLORS } from '../../constants';

type SeriesDotProps = { series: number; isOff?: boolean };

/** The colour of a series beside its name, empty when it is off; decorative. */
export function SeriesDot({ series, isOff }: SeriesDotProps): ReactElement {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'size-2 shrink-0 rounded-full',
        isOff ? 'border border-input' : SERIES_COLORS[series]?.dot,
      )}
    />
  );
}
