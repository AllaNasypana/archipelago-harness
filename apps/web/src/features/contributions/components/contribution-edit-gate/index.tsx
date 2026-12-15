import type { ReactNode } from 'react';
import { requireToday } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import { EditContribution } from '../edit-contribution';

/** Reads the api's today for Edit; unreadable, no row offers Edit. */
export async function ContributionEditGate({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}): Promise<ReactNode> {
  return <EditContribution today={await requireToday(locale)}>{children}</EditContribution>;
}
