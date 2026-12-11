import type { ReactElement, ReactNode } from 'react';
import { resolveLocale } from '@/features/i18n';
import { requireGoal } from '../../utils/require-goal';
import { preloadToday } from '../../utils/require-today';
import { GoalDetails } from './goal-details';
import { GoalLoadError } from '../goal-load-error';

type GoalDetailsGateProps = {
  params: Promise<{ locale: string; id: string }>;
  /** The Contributions section, composed by the page so this feature never imports it. */
  contributions: ReactNode;
};

/** Reads the Goal on the server, so the client gets no token and no extra data. */
export async function GoalDetailsGate({
  params,
  contributions,
}: GoalDetailsGateProps): Promise<ReactElement> {
  const locale = await resolveLocale(params);
  const { id } = await params;
  preloadToday();
  const goal = await requireGoal(locale, id);
  return goal ? (
    <GoalDetails locale={locale} goal={goal} contributions={contributions} />
  ) : (
    <GoalLoadError />
  );
}
