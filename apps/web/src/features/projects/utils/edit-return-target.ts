import type { Locale } from '@/features/i18n';
import { editReturnSchema } from '../schemas/edit-return-schema';
import type { EditReturnTarget } from '../types';
import { projectListHref } from './project-list-href';

/** One of two fixed destinations: the list in its filter, or Details; no query value becomes a path. */
export function editReturnTarget(
  locale: Locale,
  projectId: string,
  query: Record<string, string | string[] | undefined>,
): EditReturnTarget {
  const { from, status } = editReturnSchema.parse(query);
  if (from === 'list') {
    return { href: projectListHref(locale, status === 'all' ? 'all' : 'active'), toList: true };
  }
  return { href: `/${locale}/projects/${projectId}`, toList: false };
}
