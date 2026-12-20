import { formatCalendarRange, formatList, getMessages } from '@/features/i18n';
import {
  archiveWeeksLine,
  completeWeeksLine,
  IMPACT_RANGES,
  IMPACT_WEEKS,
  STAYS_LINE,
} from '@/test/fixtures/goal-impact';
import { goalImpactLines } from './goal-impact-lines';

const weeks = (count: number) => IMPACT_WEEKS.slice(0, count);

describe('goalImpactLines archive (US-06-21-web AC-1)', () => {
  it.each(['en', 'uk'] as const)('is empty with no affected Week in %s (AC-1)', (locale) => {
    const impact = { weeks: [], staysInCurrentWeek: false };

    expect(goalImpactLines(locale, getMessages(locale), 'archive', impact)).toEqual([]);
  });

  it.each(
    (['en', 'uk'] as const).flatMap((locale) => [1, 2, 5].map((count) => [locale, count] as const)),
  )('is the one weeks line in %s for %i Week(s), in the api order (AC-1)', (locale, count) => {
    const impact = { weeks: weeks(count), staysInCurrentWeek: false };

    expect(goalImpactLines(locale, getMessages(locale), 'archive', impact)).toEqual([
      archiveWeeksLine(locale, count),
    ]);
  });

  it('names each Week through formatCalendarRange joined by formatList (AC-1)', () => {
    const impact = { weeks: weeks(2), staysInCurrentWeek: false };
    const joined = formatList(
      'en',
      weeks(2).map((week) => formatCalendarRange('en', week.weekStart, week.weekEnd)),
    );

    const [line] = goalImpactLines('en', getMessages('en'), 'archive', impact);

    expect(line).toContain(joined);
    expect(joined).toBe(`${IMPACT_RANGES.en[0]} and ${IMPACT_RANGES.en[1]}`);
  });

  it('names a Week that crosses a year with both years (AC-1)', () => {
    const impact = { weeks: IMPACT_WEEKS.slice(4), staysInCurrentWeek: false };

    const [line] = goalImpactLines('en', getMessages('en'), 'archive', impact);

    expect(line).toContain('Dec 28, 2026 – Jan 3, 2027');
  });
});

describe('goalImpactLines completion (US-06-21-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'is the stays line, then the weeks line when both apply in %s (AC-2)',
    (locale) => {
      const impact = { weeks: weeks(2), staysInCurrentWeek: true };

      expect(goalImpactLines(locale, getMessages(locale), 'completion', impact)).toEqual([
        STAYS_LINE[locale],
        completeWeeksLine(locale, 2),
      ]);
    },
  );

  it.each(['en', 'uk'] as const)('is the stays line alone with no Week in %s (AC-2)', (locale) => {
    const impact = { weeks: [], staysInCurrentWeek: true };

    expect(goalImpactLines(locale, getMessages(locale), 'completion', impact)).toEqual([
      STAYS_LINE[locale],
    ]);
  });

  it.each(['en', 'uk'] as const)(
    'is the weeks line alone when the Goal does not stay in %s (AC-2)',
    (locale) => {
      const impact = { weeks: weeks(1), staysInCurrentWeek: false };

      expect(goalImpactLines(locale, getMessages(locale), 'completion', impact)).toEqual([
        completeWeeksLine(locale, 1),
      ]);
    },
  );

  it('is empty with neither (AC-2)', () => {
    const impact = { weeks: [], staysInCurrentWeek: false };

    expect(goalImpactLines('en', getMessages('en'), 'completion', impact)).toEqual([]);
  });
});
