'use client';

import { useFormDialog } from '@/hooks/use-form-dialog';
import type { EditableContribution, EditSection } from '../../types';
import { EditContributionForm } from './edit-contribution-form';

/** The form only while open with a row, so its state starts with every opening. */
export function EditContributionDialog({
  row,
  today,
  section,
  onDeleted,
}: {
  row: EditableContribution | null;
  today: string | null;
  section?: EditSection;
  onDeleted: () => void;
}) {
  const { isOpen } = useFormDialog();

  return isOpen && row && today ? (
    <EditContributionForm row={row} today={today} section={section} onDeleted={onDeleted} />
  ) : null;
}
