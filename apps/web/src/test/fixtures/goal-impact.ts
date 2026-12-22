import type { Locale } from '@/features/i18n';

/** Five Weeks as the api answers them: the last one crosses a year. */
export const IMPACT_WEEKS = [
  { weekStart: '2026-11-23', weekEnd: '2026-11-29' },
  { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
  { weekStart: '2026-12-07', weekEnd: '2026-12-13' },
  { weekStart: '2026-12-14', weekEnd: '2026-12-20' },
  { weekStart: '2026-12-28', weekEnd: '2027-01-03' },
];

/** Each Week of {@link IMPACT_WEEKS} as the calendar range with its year, plain spaces. */
export const IMPACT_RANGES: Record<Locale, string[]> = {
  en: [
    'Nov 23 – 29, 2026',
    'Nov 30 – Dec 6, 2026',
    'Dec 7 – 13, 2026',
    'Dec 14 – 20, 2026',
    'Dec 28, 2026 – Jan 3, 2027',
  ],
  uk: [
    '23–29 лист. 2026 р.',
    '30 лист. – 6 груд. 2026 р.',
    '7–13 груд. 2026 р.',
    '14–20 груд. 2026 р.',
    '28 груд. 2026 – 3 січ. 2027 рр.',
  ],
};

const AND: Record<Locale, string> = { en: ' and ', uk: ' і ' };

/** The Weeks joined as a list: "A", "A and B", "A, B, and C" (en), "A, B і C" (uk). */
export function impactList(locale: Locale, count: number): string {
  const ranges = IMPACT_RANGES[locale].slice(0, count);
  if (ranges.length < 3) return ranges.join(AND[locale]);
  const head = ranges.slice(0, -1).join(', ');
  const tail = ranges[ranges.length - 1];
  return locale === 'en' ? `${head}, and ${tail}` : `${head}${AND[locale]}${tail}`;
}

const ARCHIVE: Record<Locale, { one: string; many: string }> = {
  en: {
    one: 'It is in your plan for {weeks}. It stays there, marked Archived, and this plan will need a review.',
    many: 'It is in your plans for {weeks}. It stays there, marked Archived, and these plans will need a review.',
  },
  uk: {
    one: 'Вона є у вашому плані на {weeks}; вона залишиться там із позначкою «Архівна», а цей план потребуватиме перегляду.',
    many: 'Вона є у ваших планах на {weeks}; вона залишиться там із позначкою «Архівна», а ці плани потребуватимуть перегляду.',
  },
};

const COMPLETE: Record<Locale, { one: string; many: string }> = {
  en: {
    one: 'It is in your plan for {weeks}, which will need a review.',
    many: 'It is in your plans for {weeks}, which will need a review.',
  },
  uk: {
    one: 'Вона є у вашому плані на {weeks}, який потребуватиме перегляду.',
    many: 'Вона є у ваших планах на {weeks}, які потребуватимуть перегляду.',
  },
};

const fill = (text: string, locale: Locale, count: number) =>
  text.replace('{weeks}', impactList(locale, count));

/** The Archive weeks line for the first `count` Weeks (US-06-21-web Strings). */
export function archiveWeeksLine(locale: Locale, count: number): string {
  return fill(ARCHIVE[locale][count === 1 ? 'one' : 'many'], locale, count);
}

/** The Mark as Completed weeks line for the first `count` Weeks. */
export function completeWeeksLine(locale: Locale, count: number): string {
  return fill(COMPLETE[locale][count === 1 ? 'one' : 'many'], locale, count);
}

/** The Mark as Completed line for a Goal that stays in this week's plan. */
export const STAYS_LINE: Record<Locale, string> = {
  en: 'It stays in the plan of this week as completed.',
  uk: 'Вона залишиться в плані цього тижня як виконана.',
};

export const IMPACT_LOADING: Record<Locale, string> = {
  en: 'Checking your weekly plans…',
  uk: 'Перевіряємо ваші тижневі плани…',
};

export const IMPACT_ERROR: Record<Locale, string> = {
  en: "Couldn't check your weekly plans.",
  uk: 'Не вдалося перевірити ваші тижневі плани.',
};

export const TRY_AGAIN: Record<Locale, string> = { en: 'Try again', uk: 'Спробувати ще раз' };
