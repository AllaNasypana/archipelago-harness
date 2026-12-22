import type { ReactNode } from 'react';

type TotalHeaderCellProps = { label: string; children?: ReactNode };

/** The row header of a table's Total row: its label and the line the caller adds under it. */
export function TotalHeaderCell({ label, children }: TotalHeaderCellProps) {
  return (
    <th scope="row" className="px-4 py-3 text-left font-semibold">
      {label}
      {children}
    </th>
  );
}
