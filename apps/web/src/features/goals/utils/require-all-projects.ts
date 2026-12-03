import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { listProjects } from '@/lib/api/list-projects';
import type { ProjectFilterOption } from '../types';

// One NestJS read per request render; only the never-throwing read is cached.
const readAllProjects = cache(listProjects);

/** Every Project, archived included, in API order; `null` when they could not be read, a redirect when the session ended. */
export async function requireAllProjects(locale: Locale): Promise<ProjectFilterOption[] | null> {
  const result = await readAllProjects('all');
  if (result.ok) {
    return result.data.map(({ id, name, status }) => ({
      id,
      name,
      archived: status === 'archived',
    }));
  }
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
