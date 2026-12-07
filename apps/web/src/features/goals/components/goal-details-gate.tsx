import type { ReactElement } from 'react';
import { resolveLocale } from '@/features/i18n';
import { requireGoal } from '../utils/require-goal';
import { GoalDetails } from './goal-details';
import { GoalLoadError } from './goal-load-error';

type GoalDetailsGateProps = { params: Promise<{ locale: string; id: string }> };

/** Reads the Goal on the server, so the client gets no token and no extra data. */
export async function GoalDetailsGate({ params }: GoalDetailsGateProps): Promise<ReactElement> {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const goal = await requireGoal(locale, id);
  return goal ? <GoalDetails locale={locale} goal={goal} /> : <GoalLoadError />;
}
