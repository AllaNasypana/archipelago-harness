'use client';

import { useEffectEvent, useLayoutEffect } from 'react';
import { useFormDialogState } from '@/hooks/use-form-dialog-state';
import type { FormDialogValue } from '@/providers/form-dialog-context';

/**
 * The open state of Add Contribution for the owner of its dialog. Closed on every hide, so Activity
 * cannot bring an unchanged dialog back; the leave guard closes a changed one before it leaves.
 */
export function useAddContributionDialog(): FormDialogValue {
  const dialog = useFormDialogState();
  const closeOnHide = useEffectEvent(() => dialog.close());

  useLayoutEffect(() => () => closeOnHide(), []);

  return dialog;
}
