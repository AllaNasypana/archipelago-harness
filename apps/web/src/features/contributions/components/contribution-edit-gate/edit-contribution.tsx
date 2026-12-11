'use client';

import type { ReactNode } from 'react';
import { FormDialog } from '@/components/ui/form-dialog';
import { useEditContributionState } from '../../hooks/use-edit-contribution-state';
import { EditContributionContext } from '../edit-contribution-context';
import { EditContributionDialog } from './edit-contribution-dialog';

/**
 * The second owner of an open dialog: it owns Edit's, and renders it after `children`, never
 * around them, so the Add triggers in `children` keep Add's dialog (C4). `today` is the api's.
 */
export function EditContribution({
  today,
  children,
}: {
  today: string | null;
  children: ReactNode;
}) {
  const { dialog, row, value, handleDeleted } = useEditContributionState(today);

  return (
    <>
      <EditContributionContext value={value}>{children}</EditContributionContext>
      <FormDialog state={dialog}>
        <EditContributionDialog row={row} today={today} onDeleted={handleDeleted} />
      </FormDialog>
    </>
  );
}
