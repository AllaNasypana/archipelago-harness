'use client';

import type { ReactNode } from 'react';
import { FormDialog } from '@/components/ui/form-dialog';
import { useEditContributionState } from '../../hooks/use-edit-contribution-state';
import type { DeleteRowSource } from '../../types';
import { EditContributionContext } from '../edit-contribution-context';
import { EditContributionDialog } from './edit-contribution-dialog';

/**
 * The second owner of an open dialog: it owns Edit's, and renders it after `children`, never
 * around them, so the Add triggers in `children` keep Add's dialog (C4). `today` is the api's.
 * `latest` is a Goal Details section's row source; the list passes none.
 */
export function EditContribution({
  today,
  latest,
  children,
}: {
  today: string | null;
  latest?: DeleteRowSource;
  children: ReactNode;
}) {
  const { dialog, row, value, handleDeleted, handleLeft } = useEditContributionState(today);
  const section = latest ? { latest, onLeft: handleLeft } : undefined;

  return (
    <>
      <EditContributionContext value={value}>{children}</EditContributionContext>
      <FormDialog state={dialog}>
        <EditContributionDialog
          row={row}
          today={today}
          section={section}
          onDeleted={handleDeleted}
        />
      </FormDialog>
    </>
  );
}
