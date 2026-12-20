import { goalStepHref, projectStepHref, weeklyFocusHref, welcomeHref } from './wizard-hrefs';

describe.each(['en', 'uk'] as const)(
  'wizard hrefs in %s (US-06-14-web AC-2, AC-3, AC-4, AC-5)',
  (l) => {
    it('builds the step 1 href, with the id only when given (AC-4, AC-5)', () => {
      expect(projectStepHref(l)).toBe(`/${l}/onboarding/project`);
      expect(projectStepHref(l, 'p-1')).toBe(`/${l}/onboarding/project?project=p-1`);
    });

    it('builds the step 2 href, with the goal only when given (AC-2, AC-3)', () => {
      expect(goalStepHref(l, 'p-1')).toBe(`/${l}/onboarding/goal?project=p-1`);
      expect(goalStepHref(l, 'p-1', 'g-1')).toBe(`/${l}/onboarding/goal?project=p-1&goal=g-1`);
    });

    it('builds the step 3 href with both ids (AC-2)', () => {
      expect(weeklyFocusHref(l, 'p-1', 'g-1')).toBe(
        `/${l}/onboarding/weekly-focus?project=p-1&goal=g-1`,
      );
    });

    it('builds the Welcome href, with the id only when given (AC-5)', () => {
      expect(welcomeHref(l)).toBe(`/${l}/welcome`);
      expect(welcomeHref(l, 'p-1')).toBe(`/${l}/welcome?project=p-1`);
    });

    it('adds the goal to the step 1 and Welcome hrefs only when given (AC-7)', () => {
      expect(projectStepHref(l, 'p-1', 'g-1')).toBe(
        `/${l}/onboarding/project?project=p-1&goal=g-1`,
      );
      expect(welcomeHref(l, 'p-1', 'g-1')).toBe(`/${l}/welcome?project=p-1&goal=g-1`);
      expect(projectStepHref(l, 'p-1', undefined)).toBe(`/${l}/onboarding/project?project=p-1`);
      expect(welcomeHref(l, 'p-1', undefined)).toBe(`/${l}/welcome?project=p-1`);
    });

    it('encodes the goal of the step 1 and Welcome hrefs (AC-7)', () => {
      expect(projectStepHref(l, 'p-1', 'g/1 &')).toBe(
        `/${l}/onboarding/project?project=p-1&goal=g%2F1%20%26`,
      );
      expect(welcomeHref(l, 'p-1', 'g/1 &')).toBe(`/${l}/welcome?project=p-1&goal=g%2F1%20%26`);
    });

    it('encodes an id with a slash, a space or an ampersand in every builder (AC-5)', () => {
      const encoded = 'a%2Fb%20c%26d';

      expect(projectStepHref(l, 'a/b c&d')).toContain(`project=${encoded}`);
      expect(goalStepHref(l, 'a/b c&d', 'g/1')).toContain(`project=${encoded}&goal=g%2F1`);
      expect(weeklyFocusHref(l, 'a/b c&d', 'g 1')).toContain(`project=${encoded}&goal=g%201`);
      expect(welcomeHref(l, 'a/b c&d')).toContain(`project=${encoded}`);
    });
  },
);
