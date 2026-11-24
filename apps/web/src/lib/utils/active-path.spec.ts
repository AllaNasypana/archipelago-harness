import { isActivePath } from './active-path';

describe('isActivePath', () => {
  it.each([
    ['/en/dashboard', 'en', '/dashboard', true],
    ['/uk/goals', 'uk', '/goals', true],
    ['/en/goals/1', 'en', '/goals', true],
    ['/en/goals/1/edit', 'en', '/goals', true],
    ['/en/goalsx', 'en', '/goals', false],
    ['/en/goals-archive', 'en', '/goals', false],
    ['/en/projects', 'en', '/goals', false],
    ['/uk/goals', 'en', '/goals', false],
    ['/en', 'en', '/goals', false],
    ['/en/', 'en', '/dashboard', false],
    ['/goals', 'en', '/goals', false],
  ])('%s for locale %s and item %s is %s (AC-2)', (pathname, locale, path, expected) => {
    expect(isActivePath(pathname, locale, path)).toBe(expected);
  });
});
