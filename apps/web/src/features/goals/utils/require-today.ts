import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getToday, type Today } from '@/lib/api/get-today';

// One NestJS call per request render; only the never-throwing read is cached.
const readToday = cache(getToday);

/** The api's today and its week, `null` when unreadable, a redirect when the session ended. */
export async function requireTodayWeek(locale: Locale): Promise<Today | null> {
  const result = await readToday();
  if (result.ok) {
    const { today, weekStart, weekEnd } = result.data;
    return { today, weekStart, weekEnd };
  }
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}

/** The api's today (`YYYY-MM-DD`), `null` when it could not be read, a redirect when the session ended. */
export async function requireToday(locale: Locale): Promise<string | null> {
  return (await requireTodayWeek(locale))?.today ?? null;
}

/** Starts the today read without waiting, so it overlaps another read; `requireToday` reuses it. */
export function preloadToday(): void {
  void readToday();
}
