import type { ReactElement } from 'react';
import { requireToday } from '@/features/goals';
import { resolveLocale } from '@/features/i18n';
import { GoalContributionsView } from './goal-contributions-view';

/** Reads the api's today on the server; the view reads the rest in the browser (ADR-019). */
export async function GoalContributionsGate({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<ReactElement> {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const today = await requireToday(locale);
  return <GoalContributionsView goalId={id} today={today} />;
}
