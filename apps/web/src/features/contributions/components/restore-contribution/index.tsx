'use client';

import type { ReactNode } from 'react';
import { useRestoreContributionState } from '../../hooks/use-restore-contribution-state';
import { RestoreContributionContext } from '../restore-contribution-context';

/**
 * The owner of a row's Restore call: a re-read of the list unmounts the clicked button, so the
 * pending state and the page re-read live above the rows.
 */
export function RestoreContribution({ children }: { children: ReactNode }) {
  const value = useRestoreContributionState();

  return <RestoreContributionContext value={value}>{children}</RestoreContributionContext>;
}
