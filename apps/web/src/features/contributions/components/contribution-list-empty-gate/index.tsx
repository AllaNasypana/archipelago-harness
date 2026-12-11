import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { requireContributionForm } from '../../utils/require-contribution-form';
import { AddContributionTrigger } from '../add-contribution-trigger';
import { ContributionListEmpty } from './contribution-list-empty';
import { ContributionNoGoal } from './contribution-no-goal';

/** The list's empty block: with Add Contribution, the no-Goal block, or no action when the read failed. */
export async function ContributionListEmptyGate({
  locale,
}: {
  locale: Locale;
}): Promise<ReactElement> {
  const form = await requireContributionForm(locale);
  if (form === null) return <ContributionListEmpty locale={locale} />;
  if (form.goals.length === 0) return <ContributionNoGoal locale={locale} />;

  return <ContributionListEmpty locale={locale} action={<AddContributionTrigger />} />;
}
