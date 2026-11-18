import type { Locale } from '@/features/i18n';

export function signedOutPath(locale: Locale): string {
  return `/${locale}/login?signed-out=1`;
}
