import 'server-only';
import { redirect, RedirectType } from 'next/navigation';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getProject, type Project } from '@/lib/api/get-project';

const UNUSABLE_CODES = ['forbidden', 'project_not_found', 'validation_failed'];

// One NestJS call per request render; only the never-throwing read is cached.
const readProject = cache(getProject);

/**
 * The Active Project of a wizard URL, `null` when it could not be read; an archived, foreign,
 * unknown or malformed one leaves to the Dashboard (D-06-05 (c), D-06-36).
 */
export async function requireWizardProject(locale: Locale, id: string): Promise<Project | null> {
  const result = await readProject(id);
  if (result.ok) {
    if (result.data.status === 'archived') redirect(`/${locale}/dashboard`, RedirectType.replace);
    return result.data;
  }
  const { code } = result.error;
  await redirectIfSessionEnded(locale, code);
  if (UNUSABLE_CODES.includes(code)) redirect(`/${locale}/dashboard`, RedirectType.replace);
  return null;
}
