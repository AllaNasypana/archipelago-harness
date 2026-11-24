import type { Locale } from '@/features/i18n';

export function passwordUpdatedPath(locale: Locale): string {
  return `/${locale}/login?password-updated=1`;
}
