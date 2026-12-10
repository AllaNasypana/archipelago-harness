'use client';

import { use } from 'react';
import { SavedContributionContext } from '../components/saved-contribution-context';
import type { SavedContributionValue } from '../types';

export function useSavedContribution(): SavedContributionValue {
  const value = use(SavedContributionContext);
  if (!value) throw new Error('useSavedContribution needs an AddContribution above it');
  return value;
}
