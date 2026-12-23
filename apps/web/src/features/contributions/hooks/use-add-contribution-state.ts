'use client';

import type { FormDialogValue } from '@/providers/form-dialog-context';
import type { SavedContributionValue } from '../types';
import { useAddContributionDialog } from './use-add-contribution-dialog';
import { useSavedContributionState } from './use-saved-contribution-state';

/** What the owner of Add Contribution on the list holds: the dialog and the last saved entry. */
export function useAddContributionState(): {
  dialog: FormDialogValue;
  saved: SavedContributionValue;
} {
  return { dialog: useAddContributionDialog(), saved: useSavedContributionState() };
}
