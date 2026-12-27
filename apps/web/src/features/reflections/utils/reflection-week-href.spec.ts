import { reflectionWeekHref } from './reflection-week-href';

describe('reflectionWeekHref (AC-4)', () => {
  it.each(['en', 'uk'] as const)('keeps the %s prefix and names the Monday (AC-4)', (locale) => {
    expect(reflectionWeekHref(locale, '2026-11-23')).toBe(`/${locale}/reflection?week=2026-11-23`);
  });
});
