'use client';

import type { ReactNode } from 'react';
import { useDeleteContributionState } from '../../hooks/use-delete-contribution-state';
import { DeleteContributionContext } from '../delete-contribution-context';
import { DeleteContributionDialog } from './delete-contribution-dialog';

/**
 * The third owner of an open dialog, of Delete's: it renders the confirmation after `children`,
 * so a row whose button unmounts after a re-read does not take the dialog with it.
 */
export function DeleteContribution({ children }: { children: ReactNode }) {
  const state = useDeleteContributionState();

  return (
    <>
      <DeleteContributionContext value={state.value}>{children}</DeleteContributionContext>
      <DeleteContributionDialog state={state} />
    </>
  );
}
