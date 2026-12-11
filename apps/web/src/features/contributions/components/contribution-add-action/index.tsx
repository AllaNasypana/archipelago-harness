import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { requireContributionForm } from '../../utils/require-contribution-form';
import { AddContributionTrigger } from '../add-contribution-trigger';

/** Add Contribution for the page header, only while a Goal can receive a Contribution. */
export async function ContributionAddAction({
  locale,
}: {
  locale: Locale;
}): Promise<ReactElement | null> {
  const form = await requireContributionForm(locale);
  if (!form || form.goals.length === 0) return null;

  return <AddContributionTrigger className="w-full sm:w-auto" />;
}
