'use client';

import { useI18n } from '@/features/i18n';
import { useEditContributionForm } from '../../hooks/use-edit-contribution-form';
import type { EditableContribution } from '../../types';
import { ContributionFormView } from '../contribution-form-view';

/** Edit Contribution's dialog content; mount it per opening, its form state lives with it. */
export function EditContributionForm({
  row,
  today,
  onDeleted,
}: {
  row: EditableContribution;
  today: string;
  onDeleted: () => void;
}) {
  const { edit } = useI18n().messages.contributions;
  const state = useEditContributionForm(row, today, onDeleted);

  return (
    <ContributionFormView
      state={state}
      title={edit.title}
      submitLabel={edit.submit}
      goalHint={edit.goalHint}
      initialFocus="[data-date-picker-trigger]"
    />
  );
}
