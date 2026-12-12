import 'server-only';
import { cache } from 'react';
import { redirectIfSessionEnded } from '@/features/auth';
import type { Locale } from '@/features/i18n';
import { listProjects } from '@/lib/api/list-projects';
import type { ProjectOption } from '@/types/project';

// One NestJS read per request render; only the never-throwing read is cached.
const readActiveProjects = cache(listProjects);

/** The Active Projects as options in API order, `null` when they could not be read, a redirect when the session ended. */
export async function requireActiveProjects(locale: Locale): Promise<ProjectOption[] | null> {
  const result = await readActiveProjects('active');
  if (result.ok) return result.data.map(({ id, name }) => ({ id, name }));
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
