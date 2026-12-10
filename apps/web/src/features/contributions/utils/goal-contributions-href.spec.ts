import { goalContributionsHref } from './goal-contributions-href';

const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('goalContributionsHref (US-04-11-web AC-2, D-04-04)', () => {
  it.each(['en', 'uk'] as const)(
    'opens the list of the Goal up to today under the %s prefix (AC-2)',
    (locale) => {
      expect(goalContributionsHref(locale, GOAL, '2026-11-28')).toBe(
        `/${locale}/contributions?goalId=${GOAL}&to=2026-11-28`,
      );
    },
  );

  it('carries only goalId and to, never from (AC-2)', () => {
    const url = new URL(goalContributionsHref('en', GOAL, '2026-11-28'), 'http://x');

    expect(url.pathname).toBe('/en/contributions');
    expect([...url.searchParams.keys()].sort()).toEqual(['goalId', 'to']);
    expect(url.searchParams.has('from')).toBe(false);
  });
});
