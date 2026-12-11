import { Info } from 'lucide-react';
import type { ReactElement } from 'react';

export type CrossWeekLineProps = { text: string | null };

/**
 * The polite status above the actions that names the two weeks of a moved entry. It is always
 * mounted so a screen reader hears the text when it appears; empty, it cancels the form's gap.
 */
export function CrossWeekLine({ text }: CrossWeekLineProps): ReactElement {
  return (
    <div role="status" className="empty:-mt-5">
      {text ? (
        <div className="notice-line border-info bg-info-soft">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-info" />
          <p className="min-w-0 flex-1">{text}</p>
        </div>
      ) : null}
    </div>
  );
}
