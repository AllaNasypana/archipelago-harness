import { Suspense, type ReactElement } from 'react';
import { KeyedByPeriod, type PeriodBoundaryProps } from './keyed-by-period';

/** Every part of the page that waits for the Dashboard read sits in one. */
export function PeriodBoundary(props: PeriodBoundaryProps): ReactElement {
  return (
    <Suspense fallback={props.fallback}>
      <KeyedByPeriod {...props} />
    </Suspense>
  );
}
