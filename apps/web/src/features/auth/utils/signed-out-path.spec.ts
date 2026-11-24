import { signedOutPath } from './signed-out-path';

describe('signedOutPath', () => {
  it.each([
    ['en', '/en/login?signed-out=1'],
    ['uk', '/uk/login?signed-out=1'],
  ] as const)('maps %s to %s (AC-2)', (locale, expected) => {
    expect(signedOutPath(locale)).toBe(expected);
  });
});
