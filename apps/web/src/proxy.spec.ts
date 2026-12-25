// @vitest-environment node
import { getRedirectUrl, unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { config, proxy } from './proxy';

const origin = 'http://localhost:3000';

async function run(path: string, cookie?: string) {
  const headers = cookie === undefined ? undefined : { cookie };
  return proxy(new NextRequest(`${origin}${path}`, { headers }));
}

describe('proxy without a locale cookie', () => {
  it.each([
    ['/', '/en'],
    ['/login?returnTo=x', '/en/login?returnTo=x'],
    ['/a/b', '/en/a/b'],
  ])('redirects %s to %s with 307 (AC-1)', async (path, target) => {
    const response = await run(path);

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`);
  });

  it.each([['/en/login'], ['/uk/login?x=1']])('passes %s through (AC-1)', async (path) => {
    const response = await run(path);

    expect(getRedirectUrl(response)).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
  });
});

describe('proxy with a locale cookie', () => {
  it('redirects under /uk when the cookie is uk (AC-3)', async () => {
    const response = await run('/login?x=1', 'locale=uk');

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}/uk/login?x=1`);
  });

  it.each([['locale=en'], ['locale=fr'], ['locale=UK'], ['locale=']])(
    'redirects under /en for cookie %s (AC-3)',
    async (cookie) => {
      const response = await run('/login?x=1', cookie);

      expect(getRedirectUrl(response)).toBe(`${origin}/en/login?x=1`);
    },
  );
});

describe('proxy session redirects', () => {
  const session = '__Host-session=x';

  it.each([
    ['/en/dashboard', '/en/login'],
    ['/uk/settings/x', '/uk/login'],
    ['/en/dashboard?tab=1', '/en/login'],
    ['/en/unknown-page', '/en/login'],
    ['/uk/unknown-page', '/uk/login'],
  ])(
    'redirects %s without a session cookie to %s, dropping the query (AC-5)',
    async (path, target) => {
      const response = await run(path);

      expect(response.status).toBe(307);
      expect(getRedirectUrl(response)).toBe(`${origin}${target}`);
    },
  );

  it.each([
    ['/en/login', '/en/dashboard'],
    ['/uk/register', '/uk/dashboard'],
  ])('redirects %s with a session cookie to %s (AC-5)', async (path, target) => {
    const response = await run(path, session);

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`);
  });

  it('passes a protected page through with a session cookie (AC-5)', async () => {
    const response = await run('/en/dashboard', session);

    expect(getRedirectUrl(response)).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it.each([['/en/login'], ['/en/register']])(
    'passes public %s through without a session cookie (AC-5)',
    async (path) => {
      const response = await run(path);

      expect(getRedirectUrl(response)).toBeNull();
      expect(response.headers.get('x-middleware-next')).toBe('1');
    },
  );

  it('keeps the locale redirect first: /dashboard goes to /en/dashboard, not /login (AC-5)', async () => {
    const response = await run('/dashboard');

    expect(getRedirectUrl(response)).toBe(`${origin}/en/dashboard`);
  });

  it('counts a cookie with another name as no session (AC-5)', async () => {
    const response = await run('/en/dashboard', 'session=x');

    expect(getRedirectUrl(response)).toBe(`${origin}/en/login`);
  });
});

describe('proxy and the home page (temporary)', () => {
  it.each([
    ['/en', undefined, '/en/login'],
    ['/uk', undefined, '/uk/login'],
    ['/en', '__Host-session=x', '/en/dashboard'],
    ['/uk?x=1', '__Host-session=x', '/uk/dashboard'],
  ])('redirects %s with cookie %s to %s', async (path, cookie, target) => {
    const response = await run(path, cookie);

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`);
  });
});

describe('proxy and /welcome', () => {
  const session = '__Host-session=x';

  it.each([
    ['/en/welcome', '/en/login'],
    ['/uk/welcome', '/uk/login'],
  ])('redirects %s without a session cookie to %s (AC-5)', async (path, target) => {
    const response = await run(path);

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`);
  });

  it.each([['/en/welcome'], ['/uk/welcome']])(
    'passes %s through with a session cookie, no redirect to Dashboard (AC-5)',
    async (path) => {
      const response = await run(path, session);

      expect(getRedirectUrl(response)).toBeNull();
      expect(response.headers.get('x-middleware-next')).toBe('1');
    },
  );
});

describe('proxy and /onboarding/project (US-06-13-web AC-6)', () => {
  const session = '__Host-session=x';

  it.each([
    ['/en/onboarding/project', '/en/login'],
    ['/uk/onboarding/project', '/uk/login'],
  ])('redirects %s without a session cookie to %s (AC-6)', async (path, target) => {
    const response = await run(path);

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`);
  });

  it.each([['/en/onboarding/project'], ['/uk/onboarding/project']])(
    'passes %s through with a session cookie (AC-6)',
    async (path) => {
      const response = await run(path, session);

      expect(getRedirectUrl(response)).toBeNull();
      expect(response.headers.get('x-middleware-next')).toBe('1');
    },
  );
});

describe('proxy and /terms, /privacy (US-01-03-web AC-7)', () => {
  const session = '__Host-session=x';

  it.each([['/en/terms'], ['/en/privacy'], ['/uk/terms'], ['/uk/privacy']])(
    'passes %s through without a session cookie',
    async (path) => {
      const response = await run(path);

      expect(getRedirectUrl(response)).toBeNull();
      expect(response.headers.get('x-middleware-next')).toBe('1');
    },
  );

  it.each([['/en/terms'], ['/en/privacy'], ['/uk/terms'], ['/uk/privacy']])(
    'passes %s through with a session cookie, no redirect to Dashboard',
    async (path) => {
      const response = await run(path, session);

      expect(getRedirectUrl(response)).toBeNull();
      expect(response.headers.get('x-middleware-next')).toBe('1');
    },
  );

  it('still redirects /en/register with a session cookie to the dashboard (US-01-03-web AC-1)', async () => {
    const response = await run('/en/register', session);

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}/en/dashboard`);
  });
});

describe('proxy and /forgot-password (US-01-09-web AC-7)', () => {
  it.each([['/en/forgot-password'], ['/uk/forgot-password']])(
    'passes %s through without a session cookie',
    async (path) => {
      const response = await run(path);

      expect(getRedirectUrl(response)).toBeNull();
      expect(response.headers.get('x-middleware-next')).toBe('1');
    },
  );

  it.each([
    ['/en/forgot-password', '/en/dashboard'],
    ['/uk/forgot-password', '/uk/dashboard'],
  ])('redirects %s with a session cookie to %s', async (path, target) => {
    const response = await run(path, '__Host-session=x');

    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`);
  });
});

describe('proxy matcher', () => {
  it('skips /api, /_next and files, and runs on page routes (AC-7)', () => {
    const paths = ['/api/v1/x', '/_next/static/a.js', '/favicon.ico', '/', '/login', '/en/login'];

    const matches = Object.fromEntries(
      paths.map((url) => [url, unstable_doesMiddlewareMatch({ config, url })]),
    );

    expect(matches).toEqual({
      '/api/v1/x': false,
      '/_next/static/a.js': false,
      '/favicon.ico': false,
      '/': true,
      '/login': true,
      '/en/login': true,
    });
  });
});

describe('proxy and /reset-password (US-01-10-web AC-5)', () => {
  it.each([['/en/reset-password?token=x'], ['/uk/reset-password']])(
    'passes %s through with and without a session cookie',
    async (path) => {
      const withoutCookie = await run(path);
      const withCookie = await run(path, '__Host-session=x');

      for (const response of [withoutCookie, withCookie]) {
        expect(getRedirectUrl(response)).toBeNull();
        expect(response.headers.get('x-middleware-next')).toBe('1');
      }
    },
  );

  it('keeps the query when a locale-less /reset-password gets the default locale (AC-5)', async () => {
    const response = await run('/reset-password?token=x');
    const followed = await run('/en/reset-password?token=x');

    expect(getRedirectUrl(response)).toBe(`${origin}/en/reset-password?token=x`);
    expect(getRedirectUrl(followed)).toBeNull();
    expect(followed.headers.get('x-middleware-next')).toBe('1');
  });
});
