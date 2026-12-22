import { ProgressBar } from '@/components/ui/progress-bar';
import { formatDuration, formatShare, type Locale } from '@/features/i18n';

type ActualCellProps = { locale: Locale; share: number | null; minutes: number };

/** A share of the recorded time with its bar and minutes; the table shows it only with time. */
export function ActualCell({ locale, share, minutes }: ActualCellProps) {
  const value = share ?? 0;

  return (
    <>
      <span className="inline-flex items-center justify-end gap-3">
        <span className="numeric font-medium">{formatShare(locale, value)}</span>
        <ProgressBar value={value} size="sm" className="hidden md:block" />
      </span>
      <p className="data-table-figures">{formatDuration(locale, minutes)}</p>
    </>
  );
}
