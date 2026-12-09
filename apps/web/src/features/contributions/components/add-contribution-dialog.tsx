'use client';

import { useFormDialog } from '@/hooks/use-form-dialog';
import type { ContributionFormData } from '../types';
import { ContributionForm } from './contribution-form';

/** The form only while open, so its state starts with every opening; `form` is the current server read. */
export function AddContributionDialog({ form }: { form: ContributionFormData | null }) {
  const { isOpen } = useFormDialog();

  return isOpen ? <ContributionForm form={form} /> : null;
}
