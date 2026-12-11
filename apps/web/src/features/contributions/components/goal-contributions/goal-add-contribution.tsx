'use client';

import type { ReactNode } from 'react';
import { FormDialog } from '@/components/ui/form-dialog';

/** Owns the open state of Add Contribution on Goal Details, above the trigger and the dialog. */
export function GoalAddContribution({ children }: { children: ReactNode }) {
  return <FormDialog>{children}</FormDialog>;
}
