import { addContributionHref } from './add-contribution-href';

describe('addContributionHref (US-07-04-web AC-1)', () => {
  it.each([
    ['en', '/en/contributions?dialog=add'],
    ['uk', '/uk/contributions?dialog=add'],
  ] as const)(
    'keeps the %s prefix and asks for the Add Contribution dialog (AC-1)',
    (locale, href) => {
      expect(addContributionHref(locale)).toBe(href);
    },
  );
});
