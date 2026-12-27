import type { ReactElement, ReactNode } from 'react';

/** The row of the Summary Cards, shared with their skeletons; one column below `md`. */
export function SummaryGrid({ children }: { children: ReactNode }): ReactElement {
  return <dl className="grid gap-4 md:grid-cols-3">{children}</dl>;
}
