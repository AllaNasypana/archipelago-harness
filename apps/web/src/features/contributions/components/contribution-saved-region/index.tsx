import { Suspense, type ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { ContributionSavedGate } from './contribution-saved-gate';

/**
 * The status region under the filters. It is mounted outside any Suspense so a screen reader
 * hears the line when it appears; while empty it cancels the column gap.
 */
export function ContributionSavedRegion({ locale }: { locale: Locale }): ReactElement {
  return (
    <div role="status" className="empty:-mt-6">
      <Suspense fallback={null}>
        <ContributionSavedGate locale={locale} />
      </Suspense>
    </div>
  );
}
