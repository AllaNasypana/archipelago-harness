'use client';

import { useFormDialog } from '@/hooks/use-form-dialog';
import type { GoalContributionFormData } from '../../types';
import { ContributionForm } from '../contribution-form';

/** The form only while open; `form` is the current server read, `null` when the Goal or today is unreadable. */
export function GoalContributionDialog({ form }: { form: GoalContributionFormData | null }) {
  const { isOpen } = useFormDialog();

  if (!isOpen) return null;
  return (
    <ContributionForm
      form={form && { today: form.today, goals: [], projects: [] }}
      fixedGoal={form?.goal}
    />
  );
}
