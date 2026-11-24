import { googleFailurePath, googleSuccessPath } from './google-callback-destination';

type Flow = Parameters<typeof googleSuccessPath>[0];
const flow = (overrides: Partial<Flow> = {}): Flow => ({
  origin: 'login',
  locale: 'en',
  reason: null,
  returnTo: null,
  ...overrides,
});
const parse = (path: string) => new URL(path, 'http://internal.invalid');
const parts = (path: string) => {
  const url = parse(path);
  return { pathname: url.pathname, params: Object.fromEntries(url.searchParams) };
};

describe('googleSuccessPath', () => {
  it.each([
    ['login', 'en'],
    ['register', 'uk'],
    ['session-expired', 'uk'],
  ])('opens Welcome in the stored locale for a new account from %s (AC-3)', (origin, locale) => {
    expect(googleSuccessPath(flow({ origin, locale, returnTo: '/en/goals' }), true)).toBe(
      `/${locale}/welcome`,
    );
  });

  it.each([
    ['login', 'en', '/en/dashboard'],
    ['login', 'uk', '/uk/dashboard'],
    ['register', 'uk', '/uk/dashboard'],
  ])('opens Dashboard for an existing account from %s in %s (AC-3)', (origin, locale, expected) => {
    expect(googleSuccessPath(flow({ origin, locale }), false)).toBe(expected);
  });

  it('opens the recovery target with the stored locale from Session Expired (AC-3)', () => {
    expect(
      googleSuccessPath(
        flow({
          origin: 'session-expired',
          locale: 'uk',
          reason: 'replaced',
          returnTo: '/en/goals?x=1',
        }),
        false,
      ),
    ).toBe('/uk/goals?x=1');
  });

  it.each([
    ['no returnTo', null],
    ['a foreign returnTo', '//evil.example'],
    ['an absolute returnTo', 'https://evil.example/en/goals'],
    ['a backslash returnTo', '/en\\evil'],
    ['an auth page returnTo', '/en/login'],
  ])('opens Dashboard from Session Expired with %s (AC-3)', (_name, returnTo) => {
    expect(
      googleSuccessPath(flow({ origin: 'session-expired', locale: 'en', returnTo }), false),
    ).toBe('/en/dashboard');
  });

  it('ignores returnTo when the flow did not start on Session Expired (AC-3)', () => {
    expect(googleSuccessPath(flow({ origin: 'login', returnTo: '/en/goals' }), false)).toBe(
      '/en/dashboard',
    );
  });

  it('falls back to en for an unknown stored locale, and to Login behaviour for an unknown origin (AC-3)', () => {
    expect(
      googleSuccessPath(flow({ origin: 'nowhere', locale: 'fr', returnTo: '/en/goals' }), false),
    ).toBe('/en/dashboard');
    expect(googleSuccessPath(flow({ locale: 'fr' }), true)).toBe('/en/welcome');
  });
});

describe('googleFailurePath', () => {
  it.each([
    ['login', 'failed', 'en'],
    ['login', 'rate-limited', 'uk'],
    ['register', 'failed', 'uk'],
    ['register', 'rate-limited', 'en'],
  ] as const)(
    'returns to %s with only google-error=%s in %s (AC-4, AC-5)',
    (origin, kind, locale) => {
      expect(
        parts(
          googleFailurePath(
            flow({ origin, locale, reason: 'replaced', returnTo: '/en/goals' }),
            kind,
            'en',
          ),
        ),
      ).toEqual({ pathname: `/${locale}/${origin}`, params: { 'google-error': kind } });
    },
  );

  it('returns to Session Expired with its reason, returnTo and google-error (AC-4)', () => {
    const path = googleFailurePath(
      flow({
        origin: 'session-expired',
        locale: 'uk',
        reason: 'replaced',
        returnTo: '/uk/goals?a=1&b=2',
      }),
      'failed',
      'en',
    );

    expect(parts(path)).toEqual({
      pathname: '/uk/session-expired',
      params: { reason: 'replaced', returnTo: '/uk/goals?a=1&b=2', 'google-error': 'failed' },
    });
  });

  it('carries reason and returnTo only when stored (AC-4)', () => {
    expect(
      parts(
        googleFailurePath(flow({ origin: 'session-expired', locale: 'en' }), 'rate-limited', 'en'),
      ),
    ).toEqual({ pathname: '/en/session-expired', params: { 'google-error': 'rate-limited' } });
    expect(
      parts(
        googleFailurePath(
          flow({ origin: 'session-expired', locale: 'en', reason: 'expired' }),
          'failed',
          'en',
        ),
      ),
    ).toEqual({
      pathname: '/en/session-expired',
      params: { reason: 'expired', 'google-error': 'failed' },
    });
  });

  it.each([
    ['en', 'failed'],
    ['uk', 'failed'],
    ['uk', 'rate-limited'],
  ] as const)(
    'goes to Login in the cookie locale %s when there is no row (%s) (AC-4)',
    (locale, kind) => {
      expect(parts(googleFailurePath(null, kind, locale))).toEqual({
        pathname: `/${locale}/login`,
        params: { 'google-error': kind },
      });
    },
  );

  it('falls back to Login in en for an unknown stored origin and locale (AC-4)', () => {
    expect(
      parts(googleFailurePath(flow({ origin: 'nowhere', locale: 'fr' }), 'failed', 'uk')),
    ).toEqual({ pathname: '/en/login', params: { 'google-error': 'failed' } });
  });
});
