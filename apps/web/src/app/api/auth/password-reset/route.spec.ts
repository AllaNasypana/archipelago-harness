// @vitest-environment node
import { requestPasswordReset } from '@/lib/api/request-password-reset';
import { POST } from './route';

vi.mock('@/lib/api/request-password-reset', () => ({ requestPasswordReset: vi.fn() }));

const APP_ORIGIN = 'http://localhost:3000';
const EMAIL = 'secret.person@example.com';
const adapter = vi.mocked(requestPasswordReset);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  adapter.mockReset();
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const post = (
  body: unknown,
  { origin = APP_ORIGIN, headers = {} }: { origin?: string | null; headers?: HeadersInit } = {},
) =>
  POST(
    new Request(`${APP_ORIGIN}/api/auth/password-reset`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(origin !== null && { Origin: origin }),
        ...headers,
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
const ok = { ok: true as const, data: null };

describe('password-reset route origin (AC-7)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])('answers 403 origin_not_allowed for %s without calling NestJS', async (_name, origin) => {
    const response = await post({ email: EMAIL, locale: 'en' }, { origin });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(adapter).not.toHaveBeenCalled();
  });
});

describe('password-reset route request (AC-7)', () => {
  it('answers 400 with fieldErrors.email for an invalid email, without calling NestJS', async () => {
    const response = await post({ email: 'nope', locale: 'en' });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { email: ['is_email'] },
    });
    expect(adapter).not.toHaveBeenCalled();
  });

  it.each([
    ['malformed JSON', '{not json'],
    ['an array', [EMAIL]],
  ])('answers a bare 400 validation_failed for %s', async (_name, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(adapter).not.toHaveBeenCalled();
  });

  it('rebuilds { email, locale } and drops everything else', async () => {
    adapter.mockResolvedValue(ok);

    await post({ email: ` ${EMAIL} `, locale: 'uk', password: 'x', clientIp: '1.1.1.1' });

    expect(adapter).toHaveBeenCalledTimes(1);
    expect(adapter.mock.calls[0]?.[0]).toEqual({ email: EMAIL, locale: 'uk' });
  });

  it('takes X-Client-Ip from X-Forwarded-For and never forwards a browser X-Client-Ip', async () => {
    adapter.mockResolvedValue(ok);

    await post(
      { email: EMAIL, locale: 'en' },
      { headers: { 'X-Forwarded-For': '203.0.113.9', 'X-Client-Ip': '6.6.6.6' } },
    );

    expect(adapter.mock.calls[0]?.[1]).toBe('203.0.113.9');
  });
});

describe('password-reset route answers (AC-7)', () => {
  it('answers 204 with an empty body when the adapter is ok', async () => {
    adapter.mockResolvedValue(ok);

    const response = await post({ email: EMAIL, locale: 'en' });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
  });

  it('passes 429 through with Retry-After copied', async () => {
    adapter.mockResolvedValue({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
      retryAfter: '42',
    });

    const response = await post({ email: EMAIL, locale: 'en' });

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('42');
    expect(await response.json()).toEqual({ code: 'rate_limited' });
  });

  it('passes an adapter unexpected through as 500 { code: unexpected }', async () => {
    adapter.mockResolvedValue({ ok: false, status: 500, error: { code: 'unexpected' } });

    const response = await post({ email: EMAIL, locale: 'en' });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('passes an adapter 400 with fieldErrors through', async () => {
    adapter.mockResolvedValue({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { email: ['max_length'] } },
    });

    const response = await post({ email: EMAIL, locale: 'en' });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { email: ['max_length'] },
    });
  });
});

describe('password-reset route privacy (AC-7)', () => {
  it.each([
    ['204', () => adapter.mockResolvedValue(ok)],
    [
      'a 429',
      () =>
        adapter.mockResolvedValue({
          ok: false,
          status: 429,
          error: { code: 'rate_limited' },
          retryAfter: '5',
        }),
    ],
    [
      'a 500',
      () => adapter.mockResolvedValue({ ok: false, status: 500, error: { code: 'unexpected' } }),
    ],
  ])('sets no cookie, echoes no email and logs nothing for %s', async (_name, arrange) => {
    arrange();

    const response = await post({ email: EMAIL, locale: 'en' });

    expect(response.headers.has('set-cookie')).toBe(false);
    expect(await response.text()).not.toContain(EMAIL);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
