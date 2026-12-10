'use client';

import { useState, type MouseEvent } from 'react';
import { useFormDialogState } from '@/hooks/use-form-dialog-state';
import type { FormDialogValue } from '@/providers/form-dialog-context';
import type { EditableContribution, EditContributionValue } from '../types';

/** The Edit owner's dialog state, the row the dialog opened on and the action the rows call. */
export function useEditContributionState(today: string | null): {
  dialog: FormDialogValue;
  row: EditableContribution | null;
  value: EditContributionValue;
} {
  const dialog = useFormDialogState();
  const [row, setRow] = useState<EditableContribution | null>(null);

  function open(next: EditableContribution, event: MouseEvent<HTMLElement>) {
    setRow(next);
    dialog.rememberOpener(event);
    dialog.handleOpenChange(true);
  }

  return { dialog, row, value: { open: today === null ? null : open } };
}
