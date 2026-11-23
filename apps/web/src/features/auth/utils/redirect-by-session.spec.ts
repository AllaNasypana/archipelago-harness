// @vitest-environment node
import { NextRequest } from 'next/server';
import { redirectBySession } from './redirect-by-session';

const request = (path: string, { cookie = true, headers = {} } = {}) =>
  new NextRequest(`http://localhost:3000${path}`, {
    headers: { ...(cookie ? { cookie: '__Host-session=x' } : {}), ...headers },
  });

describe('redirectBySession return path header', () => {
  it('forwards the request path and query as x-return-to on a pass-through (AC-4)', () => {
    const response = redirectBySession(request('/en/dashboard?tab=1'), 'en');

    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('x-middleware-request-x-return-to')).toBe('/en/dashboard?tab=1');
    expect(response.headers.get('x-middleware-override-headers')?.split(',')).toContain(
      'x-return-to',
    );
  });

  it('overwrites an x-return-to header sent by the browser (AC-4)', () => {
    const response = redirectBySession(
      request('/en/dashboard', { headers: { 'x-return-to': '//evil' } }),
      'en',
    );

    expect(response.headers.get('x-middleware-request-x-return-to')).toBe('/en/dashboard');
  });

  it.each([
    ['a protected path without a cookie', '/en/dashboard', false],
    ['an auth path with a cookie', '/en/login', true],
  ])('keeps the redirect for %s, with no override header (AC-4)', (_name, path, cookie) => {
    const response = redirectBySession(request(path, { cookie }), 'en');

    expect(response.status).toBe(307);
    expect(response.headers.get('x-middleware-override-headers')).toBeNull();
    expect(response.headers.get('x-middleware-request-x-return-to')).toBeNull();
  });
});

describe('redirectBySession on Session Expired (AC-6)', () => {
  const path = '/en/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals';

  it('sends a request with a session cookie to the Dashboard and drops the query (AC-6)', () => {
    const response = redirectBySession(request(path), 'en');

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/en/dashboard');
  });

  it('keeps the locale of the redirect (AC-6)', () => {
    const response = redirectBySession(request('/uk/session-expired'), 'uk');

    expect(response.headers.get('location')).toBe('http://localhost:3000/uk/dashboard');
  });

  it('lets a request without a cookie through (AC-6)', () => {
    const response = redirectBySession(request(path, { cookie: false }), 'en');

    expect(response.status).toBe(200);
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('location')).toBeNull();
  });
});

describe('redirectBySession on Verify Email (US-01-06-web AC-1)', () => {
  it.each([
    ['en', true],
    ['en', false],
    ['uk', true],
    ['uk', false],
  ])('passes /%s/verify-email?token=x through with cookie=%s (AC-1)', (locale, cookie) => {
    const response = redirectBySession(
      request(`/${locale}/verify-email?token=x`, { cookie }),
      locale,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('location')).toBeNull();
  });
});

describe('redirectBySession on Forgot Password (US-01-09-web AC-7)', () => {
  it.each([
    ['en', '/en/forgot-password?email=x', '/en/dashboard'],
    ['uk', '/uk/forgot-password', '/uk/dashboard'],
  ])('sends %s with a session cookie to the Dashboard and drops the query', (locale, path, to) => {
    const response = redirectBySession(request(path), locale);

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(`http://localhost:3000${to}`);
  });

  it.each(['en', 'uk'])('lets a request without a cookie through in %s', (locale) => {
    const response = redirectBySession(
      request(`/${locale}/forgot-password`, { cookie: false }),
      locale,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('location')).toBeNull();
  });
});

describe('redirectBySession on Reset Password (US-01-10-web AC-5)', () => {
  it.each([
    ['en', '/en/reset-password?token=x'],
    ['uk', '/uk/reset-password'],
  ])('passes %s through with and without a session cookie', (locale, path) => {
    const results = [true, false].map((cookie) => {
      const response = redirectBySession(request(path, { cookie }), locale);
      return [
        response.status,
        response.headers.get('x-middleware-next'),
        response.headers.get('location'),
      ];
    });

    expect(results).toEqual([
      [200, '1', null],
      [200, '1', null],
    ]);
  });

  it('forwards the path and query as x-return-to on the forwarded request (AC-5)', () => {
    const response = redirectBySession(
      request('/en/reset-password?token=x', { cookie: false }),
      'en',
    );

    expect(response.headers.get('x-middleware-override-headers')?.split(',')).toContain(
      'x-return-to',
    );
    expect(response.headers.get('x-middleware-request-x-return-to')).toBe(
      '/en/reset-password?token=x',
    );
  });
});
