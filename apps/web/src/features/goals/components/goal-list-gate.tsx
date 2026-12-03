import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { requireGoals } from '../utils/require-goals';
import { GoalListEmpty } from './goal-list-empty';
import { GoalListError } from './goal-list-error';
import { GoalTable } from './goal-table';

type GoalListGateProps = { locale: Locale };

/** Reads the Goals on the server, so the client gets no token and no extra data. */
export async function GoalListGate({ locale }: GoalListGateProps): Promise<ReactElement> {
  const goals = await requireGoals(locale);
  if (!goals) return <GoalListError />;
  if (goals.length === 0) return <GoalListEmpty locale={locale} />;
  return <GoalTable locale={locale} goals={goals} />;
}
