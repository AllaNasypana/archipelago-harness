import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { hasAnyGoal } from '@/lib/api/list-goals';

// One NestJS read per request render; only the never-throwing read is cached.
const readHasAnyGoal = cache(hasAnyGoal);

/** Whether the Workspace has any Goal, archived included; `null` when it could not be read, a redirect when the session ended. */
export async function requireHasAnyGoal(locale: Locale): Promise<boolean | null> {
  const result = await readHasAnyGoal();
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
