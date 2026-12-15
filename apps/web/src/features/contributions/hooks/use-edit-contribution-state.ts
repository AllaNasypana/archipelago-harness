'use client';

import { useState, type MouseEvent } from 'react';
import { showErrorToast } from '@/components/ui/error-toast';
import { useI18n } from '@/features/i18n';
import { useFormDialogState } from '@/hooks/use-form-dialog-state';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import type { FormDialogValue } from '@/providers/form-dialog-context';
import type { EditableContribution, EditContributionValue } from '../types';

/** The Edit owner's dialog state, the row the dialog opened on, the action the rows call and the exit for a deleted entry. */
export function useEditContributionState(today: string | null): {
  dialog: FormDialogValue;
  row: EditableContribution | null;
  value: EditContributionValue;
  handleDeleted: () => void;
  handleLeft: () => void;
} {
  const { messages } = useI18n();
  const dialog = useFormDialogState();
  const [row, setRow] = useState<EditableContribution | null>(null);

  function open(next: EditableContribution, event: MouseEvent<HTMLElement>) {
    setRow(next);
    dialog.rememberOpener(event);
    dialog.handleOpenChange(true);
  }

  /** The entry is gone: the opener's row may be too, so the title takes the focus; the dialog unmounts, so the toast is a direct call (pattern 07). */
  function handleDeleted() {
    dialog.forgetOpener();
    dialog.close();
    focusPageTitle();
    showErrorToast({ tone: 'destructive', title: messages.errors.contribution_not_found });
  }

  /** The entry left the section's five newest: the same exit, with the conflict's title. */
  function handleLeft() {
    dialog.forgetOpener();
    dialog.close();
    focusPageTitle();
    showErrorToast({ tone: 'destructive', title: messages.contributions.edit.stale.title });
  }

  return { dialog, row, value: { open: today === null ? null : open }, handleDeleted, handleLeft };
}
