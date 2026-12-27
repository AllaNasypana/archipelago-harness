import type { ReactElement } from 'react';
import { cn } from '@/lib/utils/cn';
import { SERIES_COLORS } from '../../constants';

type SeriesDotProps = { series: number };

/** The colour of a series beside its name; decorative, the name says which it is. */
export function SeriesDot({ series }: SeriesDotProps): ReactElement {
  return (
    <span
      aria-hidden="true"
      className={cn('size-2 shrink-0 rounded-full', SERIES_COLORS[series]?.dot)}
    />
  );
}
