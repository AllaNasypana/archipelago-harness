'use client';

import { useFormDialog } from '@/hooks/use-form-dialog';
import type { UpdateProgressGoal } from '../../types';
import { UpdateProgressForm } from './update-progress-form';

/** The form only while the dialog is open. */
export function OpenUpdateProgressForm({ goal }: { goal: UpdateProgressGoal }) {
  const { isOpen } = useFormDialog();

  return isOpen ? <UpdateProgressForm goal={goal} /> : null;
}
