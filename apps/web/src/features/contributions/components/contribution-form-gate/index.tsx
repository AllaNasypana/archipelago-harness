import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { requireContributionForm } from '../../utils/require-contribution-form';
import { AddContributionDialog } from './add-contribution-dialog';

/** Always the dialog, so a re-read never swaps the open form's owner; `null` data offers no Goal. */
export async function ContributionFormGate({
  locale,
}: {
  locale: Locale;
}): Promise<ReactElement | null> {
  return <AddContributionDialog form={await requireContributionForm(locale)} />;
}
