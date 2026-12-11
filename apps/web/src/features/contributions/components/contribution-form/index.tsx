'use client';

import { useI18n } from '@/features/i18n';
import { useContributionForm } from '../../hooks/use-contribution-form';
import type { ContributionFormData, FixedGoal, SavedContribution } from '../../types';
import { ContributionFormView } from '../contribution-form-view';

/** Add Contribution's dialog content; mount it per opening, its form state lives with it. */
export function ContributionForm({
  form: data,
  fixedGoal,
  onSaved,
}: {
  form: ContributionFormData | null;
  fixedGoal?: FixedGoal;
  onSaved?: (saved: SavedContribution | null) => void;
}) {
  const { add } = useI18n().messages.contributions;
  const state = useContributionForm(data, { fixedGoal, onSaved });

  return <ContributionFormView state={state} title={add.action} submitLabel={add.action} />;
}
