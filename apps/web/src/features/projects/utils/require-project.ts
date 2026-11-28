import 'server-only';
import { forbidden, notFound } from 'next/navigation';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { getProject, type Project } from '@/lib/api/get-project';

const NOT_FOUND_CODES = ['project_not_found', 'validation_failed'];

// One NestJS call per request render; only the never-throwing read is cached.
const readProject = cache(getProject);

/** The Project, `null` when it could not be read, a redirect or `notFound()` or `forbidden()` otherwise. */
export async function requireProject(locale: Locale, id: string): Promise<Project | null> {
  const result = await readProject(id);
  if (result.ok) return result.data;
  const { code } = result.error;
  await redirectIfSessionEnded(locale, code);
  if (code === 'forbidden') forbidden();
  if (NOT_FOUND_CODES.includes(code)) notFound();
  return null;
}
