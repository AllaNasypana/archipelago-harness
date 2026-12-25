'use client';

import type { ReactNode } from 'react';
import { FormDialog } from '@/components/ui/form-dialog';
import { useAddContributionState } from '../../hooks/use-add-contribution-state';
import { SavedContributionContext } from '../saved-contribution-context';

/**
 * The one owner of the open dialog, above the header, the page and the list: a re-read swaps
 * triggers and blocks inside it, never the owner or the form (R17). It also owns the status of
 * the last saved entry, which the form reports and the line under the filters shows. The dialog
 * is closed when the page is hidden.
 */
export function AddContribution({ children, dialog }: { children: ReactNode; dialog: ReactNode }) {
  const { dialog: state, saved } = useAddContributionState();
  return (
    <SavedContributionContext value={saved}>
      <FormDialog state={state}>
        {children}
        {dialog}
      </FormDialog>
    </SavedContributionContext>
  );
}
