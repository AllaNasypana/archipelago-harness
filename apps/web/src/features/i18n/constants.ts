export const locales = ['en', 'uk'] as const;
export const defaultLocale = 'en';
export const LOCALE_COOKIE = 'locale';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
/** BCP 47 tags the `Intl` formatters use; the only place a locale becomes a tag (ADR-020). */
export const LOCALE_TAGS: Record<(typeof locales)[number], string> = { en: 'en-US', uk: 'uk-UA' };
