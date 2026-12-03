import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { listGoals } from '@/lib/api/list-goals';

// One NestJS read per request render; only the never-throwing read is cached.
const readGoals = cache(listGoals);

/** The Goals of the default view, `null` when they could not be read, a redirect when the session ended. */
export async function requireGoals(locale: Locale): Promise<Goal[] | null> {
  const result = await readGoals();
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
