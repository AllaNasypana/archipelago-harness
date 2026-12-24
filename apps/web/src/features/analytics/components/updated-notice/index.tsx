import { Suspense, type ReactElement } from 'react';
import { UpdatedNoticeLine } from './updated-notice-line';

/**
 * The status region under the period pills. It is mounted outside any Suspense so a screen reader
 * hears the line when it appears; while empty it cancels the column gap.
 */
export function UpdatedNotice(): ReactElement {
  return (
    <div role="status" className="empty:-mt-6">
      <Suspense fallback={null}>
        <UpdatedNoticeLine />
      </Suspense>
    </div>
  );
}
