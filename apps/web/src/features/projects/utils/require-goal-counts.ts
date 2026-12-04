import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { countGoals } from '@/lib/api/count-goals';

// One NestJS read per request render; only the never-throwing read is cached.
const readGoalCounts = cache(countGoals);

/** Goal count per Project id, `null` when it could not be read, a redirect when the session ended. */
export async function requireGoalCounts(
  locale: Locale,
): Promise<ReadonlyMap<string, number> | null> {
  const result = await readGoalCounts();
  if (result.ok)
    return new Map(result.data.map(({ projectId, goalCount }) => [projectId, goalCount]));
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
