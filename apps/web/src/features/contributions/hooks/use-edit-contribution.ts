'use client';

import { use } from 'react';
import { EditContributionContext } from '../components/edit-contribution-context';
import type { EditContributionValue } from '../types';

/** The Edit action the list rows call; throws outside an `EditContribution`. */
export function useEditContribution(): EditContributionValue {
  const value = use(EditContributionContext);
  if (!value) throw new Error('useEditContribution needs an EditContribution above it');
  return value;
}
