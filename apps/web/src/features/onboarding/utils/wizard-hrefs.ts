import type { Locale } from '@/features/i18n';

const query = (...pairs: [string, string | undefined][]) => {
  const parts = pairs
    .filter((pair): pair is [string, string] => pair[1] !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
};

export const projectStepHref = (locale: Locale, id?: string, goalId?: string) =>
  `/${locale}/onboarding/project${query(['project', id], ['goal', goalId])}`;

export const goalStepHref = (locale: Locale, projectId: string, goalId?: string) =>
  `/${locale}/onboarding/goal${query(['project', projectId], ['goal', goalId])}`;

export const weeklyFocusHref = (locale: Locale, projectId: string, goalId: string) =>
  `/${locale}/onboarding/weekly-focus${query(['project', projectId], ['goal', goalId])}`;

export const welcomeHref = (locale: Locale, projectId?: string, goalId?: string) =>
  `/${locale}/welcome${query(['project', projectId], ['goal', goalId])}`;
