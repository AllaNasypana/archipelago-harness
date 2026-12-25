'use client';

import type { ReactNode } from 'react';
import { FormDialog } from '@/components/ui/form-dialog';
import { useAddContributionDialog } from '../../hooks/use-add-contribution-dialog';

/** Owns the open state of Add Contribution on Goal Details, above the trigger and the dialog. */
export function GoalAddContribution({ children }: { children: ReactNode }) {
  const dialog = useAddContributionDialog();
  return <FormDialog state={dialog}>{children}</FormDialog>;
}
