import type { ReactNode } from 'react';
import { formatDuration, formatShare, type Locale } from '@/features/i18n';

type ActualCellProps = { locale: Locale; share: number; minutes: number; children?: ReactNode };

/** A share of the recorded time with its minutes; the caller may draw a bar beside the share. */
export function ActualCell({ locale, share, minutes, children }: ActualCellProps) {
  return (
    <>
      <span className="inline-flex items-center justify-end gap-3">
        <span className="numeric font-medium">{formatShare(locale, share)}</span>
        {children}
      </span>
      <p className="data-table-figures whitespace-normal group-hover:text-foreground sm:whitespace-nowrap">
        {formatDuration(locale, minutes)}
      </p>
    </>
  );
}
