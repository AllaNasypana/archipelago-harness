// @vitest-environment node
import { revalidatePath } from 'next/cache';
import { invalidLink, verifyEmail } from '@/lib/api/verify-email';
import { POST } from './route';

vi.mock('@/lib/api/verify-email', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/verify-email')>()),
  verifyEmail: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const APP_ORIGIN = 'http://localhost:3000';
const TOKEN = 'tok-SECRET_123';
const adapter = vi.mocked(verifyEmail);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  adapter.mockReset();
  vi.mocked(revalidatePath).mockReset();
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'info');
  vi.spyOn(console, 'warn');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const post = (body: unknown, origin: string | null = APP_ORIGIN) =>
  POST(
    new Request(`${APP_ORIGIN}/api/auth/verify-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(origin !== null && { Origin: origin }),
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
const ok = { ok: true as const, data: null };

describe('verify-email route origin (AC-3)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s without calling NestJS (AC-6)',
    async (_name, origin) => {
      const response = await post({ token: TOKEN }, origin);

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(adapter).not.toHaveBeenCalled();
    },
  );
});

describe('verify-email route request (AC-3)', () => {
  it.each([
    ['malformed JSON', '{not json'],
    ['an empty object', {}],
    ['a non-string token', { token: 1 }],
    ['an array', [TOKEN]],
  ])(
    'answers 422 verification_link_invalid for %s without calling NestJS (AC-3)',
    async (_name, body) => {
      const response = await post(body);

      expect(response.status).toBe(invalidLink.status);
      expect(await response.json()).toEqual({ code: 'verification_link_invalid' });
      expect(adapter).not.toHaveBeenCalled();
    },
  );

  it('forwards the token string only, dropping extra keys (AC-3)', async () => {
    adapter.mockResolvedValue(ok);

    await post({ token: TOKEN, userId: 'u', email: 'a@b.c' });

    expect(adapter).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledWith(TOKEN);
  });
});

describe('verify-email route answers (AC-4, AC-5, AC-6)', () => {
  it('answers 204 with an empty body when the adapter is ok (AC-4)', async () => {
    adapter.mockResolvedValue(ok);

    const response = await post({ token: TOKEN });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
  });

  it('marks the Dashboard for revalidation after a successful verification', async () => {
    adapter.mockResolvedValue(ok);

    await post({ token: TOKEN });

    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(
      '/[locale]/(protected)/dashboard',
      'page',
    );
  });

  it('revalidates nothing when the verification fails', async () => {
    adapter.mockResolvedValue({
      ok: false,
      status: 422,
      error: { code: 'verification_link_expired' },
    });

    await post({ token: TOKEN });

    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ['422 expired', { ok: false, status: 422, error: { code: 'verification_link_expired' } }],
    ['422 invalid', { ok: false, status: 422, error: { code: 'verification_link_invalid' } }],
    ['500 unexpected', { ok: false, status: 500, error: { code: 'unexpected' } }],
  ] as const)('passes %s through as status and { code } (AC-5, AC-6)', async (_name, failure) => {
    adapter.mockResolvedValue(failure);

    const response = await post({ token: TOKEN });

    expect(response.status).toBe(failure.status);
    expect(await response.json()).toEqual(failure.error);
  });
});

describe('verify-email route privacy (AC-7)', () => {
  it.each([
    ['204', () => adapter.mockResolvedValue(ok)],
    [
      'a 422',
      () =>
        adapter.mockResolvedValue({
          ok: false,
          status: 422,
          error: { code: 'verification_link_expired' },
        }),
    ],
    [
      'a 500',
      () => adapter.mockResolvedValue({ ok: false, status: 500, error: { code: 'unexpected' } }),
    ],
  ])('sets no cookie, echoes no token and logs nothing for %s (AC-7)', async (_name, arrange) => {
    arrange();

    const response = await post({ token: TOKEN });

    expect(response.headers.has('set-cookie')).toBe(false);
    expect(await response.text()).not.toContain(TOKEN);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
