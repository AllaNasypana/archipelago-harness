import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getToday } from '@/lib/api/get-today';

// One NestJS call per request render; only the never-throwing read is cached.
const readToday = cache(getToday);

/** The api's today (`YYYY-MM-DD`), `null` when it could not be read, a redirect when the session ended. */
export async function requireToday(locale: Locale): Promise<string | null> {
  const result = await readToday();
  if (result.ok) return result.data.today;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
