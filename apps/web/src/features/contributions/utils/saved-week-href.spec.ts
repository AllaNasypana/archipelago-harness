import { savedWeekHref } from './saved-week-href';

const CURRENT = { today: '2026-12-10', weekStart: '2026-12-07', weekEnd: '2026-12-13' };

describe('savedWeekHref (AC-3, D-04-15)', () => {
  it.each([
    ['en', '/en/contributions'],
    ['uk', '/uk/contributions'],
  ] as const)('is the bare list for the current week, %s (AC-3)', (locale, href) => {
    expect(savedWeekHref(locale, { weekStart: '2026-12-07', weekEnd: '2026-12-13' }, CURRENT)).toBe(
      href,
    );
  });

  it.each([
    ['en', '/en/contributions?from=2026-11-30&to=2026-12-06'],
    ['uk', '/uk/contributions?from=2026-11-30&to=2026-12-06'],
  ] as const)(
    'is from and to of another week, %s, with no Project or Goal (AC-3)',
    (locale, href) => {
      expect(
        savedWeekHref(locale, { weekStart: '2026-11-30', weekEnd: '2026-12-06' }, CURRENT),
      ).toBe(href);
    },
  );

  it('is from and to for a future week (AC-3)', () => {
    expect(savedWeekHref('en', { weekStart: '2026-12-14', weekEnd: '2026-12-20' }, CURRENT)).toBe(
      '/en/contributions?from=2026-12-14&to=2026-12-20',
    );
  });
});
