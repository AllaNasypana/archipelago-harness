// @vitest-environment node
import { NextRequest } from 'next/server';
import { beginGoogleFlow } from '@/lib/auth/google-flow';
import { GET } from './route';

vi.mock('@/lib/auth/google-flow');

const GOOGLE_URL = 'https://accounts.google.com/o/oauth2/v2/auth?state=S';
const call = (query: string) =>
  GET(new NextRequest(`http://localhost:3000/api/auth/google/start${query}`));
const target = (response: Response) =>
  new URL(response.headers.get('location') as string, 'http://localhost:3000');
const parts = (response: Response) => ({
  pathname: target(response).pathname,
  params: Object.fromEntries(target(response).searchParams),
});
const input = () => vi.mocked(beginGoogleFlow).mock.calls[0]?.[0];

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', 'http://localhost:3000');
  vi.mocked(beginGoogleFlow).mockReset().mockResolvedValue(GOOGLE_URL);
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('GET /api/auth/google/start (unit)', () => {
  it('answers 302 to the Google URL that beginGoogleFlow returns (AC-2)', async () => {
    const response = await call('?from=register&locale=uk&timeZone=Europe%2FKyiv');

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(GOOGLE_URL);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
  });

  it('hands the parsed query to beginGoogleFlow (AC-2)', async () => {
    await call('?from=register&locale=uk&timeZone=Europe%2FKyiv');

    expect(beginGoogleFlow).toHaveBeenCalledTimes(1);
    expect(input()).toMatchObject({ origin: 'register', locale: 'uk', timeZone: 'Europe/Kyiv' });
  });

  it('hands Session Expired its reason and a valid returnTo (AC-2)', async () => {
    await call('?from=session-expired&locale=en&reason=replaced&returnTo=%2Fen%2Fgoals%3Fx%3D1');

    expect(input()).toMatchObject({
      origin: 'session-expired',
      reason: 'replaced',
      returnTo: '/en/goals?x=1',
    });
  });

  it.each([
    ['a protocol-relative URL', '//evil.example'],
    ['an absolute URL', 'https://evil.example/en/goals'],
    ['a path under no locale', '/goals'],
    ['a backslash path', '/en\\evil'],
  ])('does not pass %s as returnTo (AC-2)', async (_name, returnTo) => {
    await call(`?from=session-expired&returnTo=${encodeURIComponent(returnTo)}`);

    expect(input()?.returnTo).toBeUndefined();
  });

  it('does not pass reason or returnTo when the flow starts on Login (AC-2)', async () => {
    await call('?from=login&reason=replaced&returnTo=%2Fen%2Fgoals');

    expect(input()).toMatchObject({ origin: 'login' });
    expect(input()?.reason).toBeUndefined();
    expect(input()?.returnTo).toBeUndefined();
  });

  it('falls back to Login in English for a missing or unknown query (AC-2)', async () => {
    await call('?from=elsewhere&locale=fr');

    expect(input()).toMatchObject({ origin: 'login', locale: 'en' });
  });

  it.each([
    ['login', 'en', '/en/login', { 'google-error': 'failed' }],
    ['register', 'uk', '/uk/register', { 'google-error': 'failed' }],
  ])(
    'goes back to %s in %s with google-error=failed when the flow cannot start (AC-4)',
    async (from, locale, pathname, params) => {
      vi.mocked(beginGoogleFlow).mockResolvedValue(null);

      const response = await call(`?from=${from}&locale=${locale}`);

      expect(response.status).toBe(302);
      expect(parts(response)).toEqual({ pathname, params });
      expect(response.headers.get('location')).not.toContain('google.com');
    },
  );

  it('keeps the reason and the validated returnTo of Session Expired when the flow cannot start (AC-4)', async () => {
    vi.mocked(beginGoogleFlow).mockResolvedValue(null);

    const response = await call(
      '?from=session-expired&locale=uk&reason=replaced&returnTo=%2Fuk%2Fgoals',
    );

    expect(parts(response)).toEqual({
      pathname: '/uk/session-expired',
      params: { reason: 'replaced', returnTo: '/uk/goals', 'google-error': 'failed' },
    });
  });

  it('drops a foreign returnTo from the failure path too (AC-4)', async () => {
    vi.mocked(beginGoogleFlow).mockResolvedValue(null);

    const response = await call('?from=session-expired&locale=en&returnTo=%2F%2Fevil.example');

    expect(parts(response).params).toEqual({ 'google-error': 'failed' });
  });
});

describe('GET /api/auth/google/start on a request origin other than APP_ORIGIN (US-00-35 AC-2)', () => {
  const PUBLIC_ORIGIN = 'https://app.example.test';
  const callFrom = (query: string) =>
    GET(new NextRequest(`http://localhost:3000/api/auth/google/start${query}`));

  beforeEach(() => {
    vi.stubEnv('APP_ORIGIN', PUBLIC_ORIGIN);
  });

  it.each([
    ['?from=login&locale=en', `${PUBLIC_ORIGIN}/en/login?google-error=failed`],
    [
      '?from=session-expired&locale=uk&reason=replaced&returnTo=%2Fuk%2Fgoals',
      `${PUBLIC_ORIGIN}/uk/session-expired?reason=replaced&returnTo=%2Fuk%2Fgoals&google-error=failed`,
    ],
  ])(
    'redirects to the failure path on APP_ORIGIN when the flow cannot start: %s (AC-2)',
    async (query, expected) => {
      vi.mocked(beginGoogleFlow).mockResolvedValue(null);

      const response = await callFrom(query);

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe(expected);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    },
  );

  it('still redirects to exactly the Google URL when the flow begins (AC-2)', async () => {
    const response = await callFrom('?from=login&locale=en');

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(GOOGLE_URL);
  });
});
