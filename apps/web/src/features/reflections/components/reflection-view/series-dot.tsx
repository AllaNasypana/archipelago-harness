import type { ReactElement } from 'react';
import { cn } from '@/lib/utils/cn';
import type { SeriesColor } from '../../types';

type SeriesDotProps = { color: SeriesColor; isOff?: boolean };

/** The colour of a series beside its name, empty when it is off; decorative. */
export function SeriesDot({ color, isOff }: SeriesDotProps): ReactElement {
  return (
    <span
      aria-hidden="true"
      className={cn('size-2 shrink-0 rounded-full', isOff ? 'border border-input' : color.dot)}
    />
  );
}
