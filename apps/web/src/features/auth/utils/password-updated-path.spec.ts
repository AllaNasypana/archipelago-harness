import { passwordUpdatedPath } from './password-updated-path';

describe('passwordUpdatedPath', () => {
  it.each([
    ['en', '/en/login?password-updated=1'],
    ['uk', '/uk/login?password-updated=1'],
  ] as const)('builds the Login path with the notice flag for %s (AC-2)', (locale, path) => {
    expect(passwordUpdatedPath(locale)).toBe(path);
  });
});
