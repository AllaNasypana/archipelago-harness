import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import type { ProjectSummary } from '@/lib/api/get-project';
import { listProjects } from '@/lib/api/list-projects';
import type { ProjectStatusFilter } from '../types';

// One NestJS read per request render and status; only the never-throwing read is cached.
const readProjects = cache(listProjects);

/** The Projects of the view, `null` when they could not be read, a redirect when the session ended. */
export async function requireProjects(
  locale: Locale,
  status: ProjectStatusFilter,
): Promise<ProjectSummary[] | null> {
  const result = await readProjects(status);
  if (result.ok) return result.data;
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
