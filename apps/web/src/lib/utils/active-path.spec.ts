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

describe('isActivePath under an unknown URL', () => {
  const paths = [
    '/dashboard',
    '/projects',
    '/goals',
    '/contributions',
    '/weekly-focus',
    '/reflection',
  ];

  it.each(paths)('/en/unknown-page leaves %s inactive (AC-1)', (path) => {
    expect(isActivePath('/en/unknown-page', 'en', path)).toBe(false);
  });

  it.each(paths)('/en/goals activates only Goals, not %s (AC-1)', (path) => {
    expect(isActivePath('/en/goals', 'en', path)).toBe(path === '/goals');
  });
});
