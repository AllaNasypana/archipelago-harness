import type { Locale } from '@/features/i18n';

/** The overview of Reflection, without a week. */
export function reflectionHref(locale: Locale): string {
  return `/${locale}/reflection`;
}
