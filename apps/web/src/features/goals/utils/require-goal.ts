import 'server-only';
import { forbidden, notFound } from 'next/navigation';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getGoal, type GoalRead } from '@/lib/api/get-goal';

const NOT_FOUND_CODES = ['goal_not_found', 'validation_failed'];

// One NestJS call per request render; only the never-throwing read is cached.
const readGoal = cache(getGoal);

/** The Goal, `null` when it could not be read, a redirect or `notFound()` or `forbidden()` otherwise. */
export async function requireGoal(locale: Locale, id: string): Promise<GoalRead | null> {
  const result = await readGoal(id);
  if (result.ok) return result.data;
  const { code } = result.error;
  await redirectIfSessionEnded(locale, code);
  if (code === 'forbidden') forbidden();
  if (NOT_FOUND_CODES.includes(code)) notFound();
  return null;
}
