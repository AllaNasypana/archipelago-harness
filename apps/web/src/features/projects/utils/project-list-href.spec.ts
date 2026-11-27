import { projectListHref } from './project-list-href';

describe('projectListHref', () => {
  it.each([
    ['en', 'active', '/en/projects'],
    ['en', 'archived', '/en/projects?status=archived'],
    ['en', 'all', '/en/projects?status=all'],
    ['uk', 'active', '/uk/projects'],
    ['uk', 'archived', '/uk/projects?status=archived'],
    ['uk', 'all', '/uk/projects?status=all'],
  ] as const)('builds the %s %s href (AC-2)', (locale, status, href) => {
    expect(projectListHref(locale, status)).toBe(href);
  });
});
