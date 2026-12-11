'use client';

import { use } from 'react';
import { DeleteContributionContext } from '../components/delete-contribution-context';
import type { DeleteContributionValue } from '../types';

/** The Delete action the list rows call; throws outside a `DeleteContribution`. */
export function useDeleteContribution(): DeleteContributionValue {
  const value = use(DeleteContributionContext);
  if (!value) throw new Error('useDeleteContribution must be used within DeleteContribution');
  return value;
}
