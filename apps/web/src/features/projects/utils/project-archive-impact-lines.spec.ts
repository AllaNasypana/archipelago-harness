import { formatCalendarRange, formatList, getMessages } from '@/features/i18n';
import { IMPACT_WEEKS } from '@/test/fixtures/goal-impact';
import { projectGoalsLine, projectWeeksLine } from '@/test/fixtures/project-archive-impact';
import { projectArchiveImpactLines } from './project-archive-impact-lines';

const weeks = (count: number) => IMPACT_WEEKS.slice(0, count);
const lines = (locale: 'en' | 'uk', goalCount: number, count: number) =>
  projectArchiveImpactLines(locale, getMessages(locale), { goalCount, weeks: weeks(count) });

describe('projectArchiveImpactLines (US-06-22-web AC-1, AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'is no line at all with no Goal and no Week in %s (AC-2)',
    (locale) => {
      expect(lines(locale, 0, 0)).toEqual({ goalsLine: null, weeksLine: null });
    },
  );

  it.each(
    (['en', 'uk'] as const).flatMap((locale) => [1, 2, 3, 5].map((n) => [locale, n] as const)),
  )(
    'is the %s Goals line for %i Goal(s) and no weeks line without Weeks (AC-1, AC-2)',
    (locale, n) => {
      expect(lines(locale, n, 0)).toEqual({
        goalsLine: projectGoalsLine(locale, n),
        weeksLine: null,
      });
    },
  );

  it.each((['en', 'uk'] as const).flatMap((locale) => [1, 2, 5].map((n) => [locale, n] as const)))(
    'is the %s weeks line for %i Week(s) and no Goals line without Goals (AC-1, AC-2)',
    (locale, n) => {
      expect(lines(locale, 0, n)).toEqual({
        goalsLine: null,
        weeksLine: projectWeeksLine(locale, n),
      });
    },
  );

  it('puts every {count} in the Goals line and names the Weeks through formatCalendarRange joined by formatList (AC-1)', () => {
    const joined = formatList(
      'en',
      weeks(2).map((week) => formatCalendarRange('en', week.weekStart, week.weekEnd)),
    );

    const { goalsLine, weeksLine } = lines('en', 3, 2);

    expect(goalsLine).toContain('3');
    expect(goalsLine).not.toContain('{count}');
    expect(weeksLine).toContain(joined);
    expect(weeksLine).not.toContain('{weeks}');
  });

  it('names a Week that crosses a year with both years (AC-1)', () => {
    const impact = { goalCount: 1, weeks: IMPACT_WEEKS.slice(4) };

    const { weeksLine } = projectArchiveImpactLines('en', getMessages('en'), impact);

    expect(weeksLine).toContain('Dec 28, 2026 – Jan 3, 2027');
  });
});
