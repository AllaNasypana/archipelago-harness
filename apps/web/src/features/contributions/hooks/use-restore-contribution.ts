'use client';

import { use } from 'react';
import { RestoreContributionContext } from '../components/restore-contribution-context';
import type { RestoreContributionValue } from '../types';

/** The Restore action the list rows call; throws outside a `RestoreContribution`. */
export function useRestoreContribution(): RestoreContributionValue {
  const value = use(RestoreContributionContext);
  if (!value) throw new Error('useRestoreContribution must be used within RestoreContribution');
  return value;
}
