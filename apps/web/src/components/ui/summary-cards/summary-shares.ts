import type { ComparedVersion } from '@/lib/api/version-attention';
import type { SummaryShares } from './types';

export function summaryShares(version: ComparedVersion | null): SummaryShares {
  if (version === null) return { reason: 'noPlan' };
  const { focus, focusMinutes, unplanned, unplannedMinutes } = version;
  // The shares are `null` exactly when no time is tracked (BR-025).
  if (focus === null || unplanned === null) return { reason: 'noActual' };
  return { reason: null, focus, focusMinutes, unplanned, unplannedMinutes };
}
