import type { ReactElement } from 'react';

export function WeekRangeFallback(): ReactElement {
  return <span aria-hidden="true" className="skeleton mt-1 h-5 w-44" />;
}
