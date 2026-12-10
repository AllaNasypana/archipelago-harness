import { TriangleAlert } from 'lucide-react';
import type { ReactElement } from 'react';

export type DayTotalWarningProps = { text: string | null };

/**
 * The polite status above the actions that names a day over 24 h. It is always mounted so a
 * screen reader hears the text when it appears; empty, it cancels the form's gap.
 */
export function DayTotalWarning({ text }: DayTotalWarningProps): ReactElement {
  return (
    <div role="status" className="empty:-mt-5">
      {text ? (
        <div className="flex items-start gap-3 rounded-lg border border-warning bg-warning-soft p-3 text-sm">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
          <p className="min-w-0 flex-1">{text}</p>
        </div>
      ) : null}
    </div>
  );
}
