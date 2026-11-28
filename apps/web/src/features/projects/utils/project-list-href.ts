import type { Locale } from '@/features/i18n';
import type { ProjectStatusFilter } from '../types';

export function projectListHref(locale: Locale, status: ProjectStatusFilter): string {
  const base = `/${locale}/projects`;
  return status === 'active' ? base : `${base}?status=${status}`;
}
