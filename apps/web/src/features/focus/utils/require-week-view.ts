import 'server-only';
import { cache } from 'react';
import { redirect, RedirectType } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { requireTodayWeek } from '@/features/goals';
import type { Locale } from '@/features/i18n';
import { getWeekOf } from '@/lib/api/get-week-of';
import { getWeekPlanningState } from '@/lib/api/get-week-planning-state';
import type { WeekView, WeeklyFocusTab } from '../types';
import { weeklyFocusHref } from './weekly-focus-href';

const replace = (locale: Locale, tab: WeeklyFocusTab, week?: string): never =>
  redirect(weeklyFocusHref(locale, { week, tab }), RedirectType.replace);

/** A week the api refused becomes the Monday it names, else the current week (D-06-06). */
async function correctWeek(locale: Locale, week: string, tab: WeeklyFocusTab): Promise<null> {
  const named = await getWeekOf(week);
  if (named.ok) {
    return replace(locale, tab, named.data.weekStart === week ? undefined : named.data.weekStart);
  }
  if (named.status === 400) return replace(locale, tab);
  await redirectIfSessionEnded(locale, named.error.code);
  return null;
}

async function resolveWeekView(
  locale: Locale,
  week: string | null | undefined,
  tab: WeeklyFocusTab,
): Promise<WeekView | null> {
  if (week === null) return replace(locale, tab);

  const [today, state] =
    week === undefined
      ? await readCurrentWeek(locale)
      : await Promise.all([requireTodayWeek(locale), getWeekPlanningState(week)]);

  if (state?.ok) return today ? { today: today.today, ...state.data } : null;
  if (state?.status === 400 && week !== undefined) return correctWeek(locale, week, tab);
  if (state) await redirectIfSessionEnded(locale, state.error.code);
  return null;
}

async function readCurrentWeek(locale: Locale) {
  const today = await requireTodayWeek(locale);
  const state = today ? await getWeekPlanningState(today.weekStart) : null;
  return [today, state] as const;
}

/** One read of the URL's week for all gates of a render; redirects itself, `null` is Load error. */
export const requireWeekView = cache(resolveWeekView);
