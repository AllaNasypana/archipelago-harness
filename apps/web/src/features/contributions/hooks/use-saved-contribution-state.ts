'use client';

import { useLayoutEffect, useState } from 'react';
import type { SavedContribution, SavedContributionStamp, SavedContributionValue } from '../types';

/**
 * The owner of the saved-entry status: the entry and the page URL it was saved on. Cleared on
 * every hide or unmount, so Activity cannot bring a stale line back.
 */
export function useSavedContributionState(): SavedContributionValue {
  const [stamp, setStamp] = useState<SavedContributionStamp | null>(null);

  function clear() {
    setStamp(null);
  }

  function report(entry: SavedContribution | null) {
    setStamp(
      entry && {
        entry,
        pathname: window.location.pathname,
        search: new URLSearchParams(window.location.search).toString(),
      },
    );
  }

  useLayoutEffect(() => clear, []);

  return { stamp, report, clear };
}
