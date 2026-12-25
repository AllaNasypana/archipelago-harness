import type { ReactNode } from 'react';

type TotalHeaderCellProps = { label: ReactNode; children?: ReactNode };

/** The row header of a table's Total row: its label and the line the caller adds under it. */
export function TotalHeaderCell({ label, children }: TotalHeaderCellProps) {
  return (
    <th scope="row" className="px-2 py-3 text-left font-semibold sm:px-4 md:px-2 lg:px-4">
      {label}
      {children}
    </th>
  );
}
