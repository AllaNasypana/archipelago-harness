'use client';

import type { ReactNode } from 'react';
import { UnsavedChangesDialog } from '@/components/ui/unsaved-changes-dialog';
import { useLeaveGuardState } from './use-leave-guard-state';
import { LeaveGuardContext } from '@/providers/leave-guard-context';

/** One guard and one Unsaved Changes dialog for every page below it. */
export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const { guard, dialog } = useLeaveGuardState();

  return (
    <LeaveGuardContext value={guard}>
      {children}
      <UnsavedChangesDialog {...dialog} />
    </LeaveGuardContext>
  );
}
