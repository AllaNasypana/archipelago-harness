import { Zap } from 'lucide-react';
import type { ReactNode } from 'react';

type UnplannedHeaderCellProps = { label: string; children?: ReactNode };

/** The row header of the Unplanned Attention row: its icon, its name and what the caller adds. */
export function UnplannedHeaderCell({ label, children }: UnplannedHeaderCellProps) {
  return (
    <th scope="row" className="px-2 py-3 text-left font-normal sm:px-4 md:px-2 lg:px-4">
      <span className="data-table-tags">
        <Zap aria-hidden="true" className="mt-0.5 size-4 text-muted-foreground" />
        <span className="wrap-anywhere font-medium">{label}</span>
      </span>
      {children}
    </th>
  );
}
