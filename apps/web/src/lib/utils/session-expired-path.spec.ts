import { sessionExpiredPath, sessionExpiredReason } from './session-expired-path';

describe('sessionExpiredReason', () => {
  it.each([
    ['session_expired', 'expired'],
    ['session_invalid', 'replaced'],
  ] as const)('maps %s to %s (AC-4)', (code, reason) => {
    expect(sessionExpiredReason(code)).toBe(reason);
  });
});

describe('sessionExpiredPath', () => {
  it.each([
    ['en', 'session_expired', '/en/session-expired?reason=expired'],
    ['uk', 'session_invalid', '/uk/session-expired?reason=replaced'],
  ] as const)('builds the %s path for %s without returnTo (AC-4)', (locale, code, expected) => {
    expect(sessionExpiredPath(locale, code, null)).toBe(expected);
  });

  it('URL-encodes returnTo with its query (AC-4)', () => {
    expect(sessionExpiredPath('uk', 'session_expired', '/uk/goals?x=1&y=2')).toBe(
      '/uk/session-expired?reason=expired&returnTo=%2Fuk%2Fgoals%3Fx%3D1%26y%3D2',
    );
  });

  it('round-trips returnTo through URLSearchParams (AC-4)', () => {
    const path = sessionExpiredPath('en', 'session_invalid', '/en/goals?a=b&c=%D0%B0');
    expect(new URL(path, 'http://x').searchParams.get('returnTo')).toBe('/en/goals?a=b&c=%D0%B0');
  });
});

describe('sessionExpiredPath locale (AC-7)', () => {
  it('takes any string as the locale segment, no feature type needed', () => {
    expect(sessionExpiredPath('xx', 'session_expired', null)).toBe(
      '/xx/session-expired?reason=expired',
    );
  });
});
