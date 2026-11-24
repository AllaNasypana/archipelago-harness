// @vitest-environment node
import { confirmPasswordReset, invalidResetLink } from '@/lib/api/confirm-password-reset';
import type { ApiFailure } from '@/lib/api/types';
import { signOut } from '@/lib/api/sign-out';
import { signOutSession } from '@/lib/auth/session';
import { POST } from './route';

vi.mock('@/lib/api/confirm-password-reset', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/confirm-password-reset')>()),
  confirmPasswordReset: vi.fn(),
}));
vi.mock('@/lib/api/sign-out', () => ({ signOut: vi.fn() }));
vi.mock('@/lib/auth/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/session')>()),
  signOutSession: vi.fn(),
}));

const APP_ORIGIN = 'http://localhost:3000';
const TOKEN = 'tok-SECRET_123';
const PASSWORD = 'Abcdef1!-SECRET';
const REFRESH = 'REFRESH-secret-credential';
const adapter = vi.mocked(confirmPasswordReset);
const endSession = vi.mocked(signOutSession);
const revoke = vi.mocked(signOut);
const ok = { ok: true as const, data: null };
const valid = { token: TOKEN, password: PASSWORD, passwordConfirmation: PASSWORD };

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  adapter.mockReset();
  endSession.mockReset().mockResolvedValue(null);
  revoke.mockReset().mockResolvedValue(undefined);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const post = (body: unknown, origin: string | null = APP_ORIGIN) =>
  POST(
    new Request(`${APP_ORIGIN}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(origin !== null && { Origin: origin }),
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

describe('confirm route origin (AC-6)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])('answers 403 origin_not_allowed for %s without any call (AC-6)', async (_name, origin) => {
    const response = await post(valid, origin);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(adapter).not.toHaveBeenCalled();
    expect(endSession).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
  });
});

describe('confirm route request (AC-6, D3)', () => {
  it.each([
    ['unreadable JSON', '{not json'],
    ['an array', [valid]],
    ['a string', '"text"'],
  ])('answers 400 validation_failed without fieldErrors for %s', async (_name, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(adapter).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing token', { password: PASSWORD, passwordConfirmation: PASSWORD }],
    ['an empty token', { ...valid, token: '' }],
    ['a non-string token', { ...valid, token: 1 }],
    ['a 1025-unit token', { ...valid, token: 'a'.repeat(1025) }],
    ['a bad token and bad passwords', { token: '', password: 'a', passwordConfirmation: 'b' }],
  ])(
    'answers 422 password_reset_link_invalid for %s without calling NestJS',
    async (_name, body) => {
      const response = await post(body);

      expect(response.status).toBe(invalidResetLink.status);
      expect(await response.json()).toEqual({ code: 'password_reset_link_invalid' });
      expect(adapter).not.toHaveBeenCalled();
      expect(endSession).not.toHaveBeenCalled();
    },
  );

  it('answers 400 with fieldErrors for password errors and calls nothing (AC-1, AC-6)', async () => {
    const response = await post({ ...valid, password: 'abc', passwordConfirmation: 'abd' });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { password: ['min_length'], passwordConfirmation: ['matches_password'] },
    });
    expect(adapter).not.toHaveBeenCalled();
    expect(endSession).not.toHaveBeenCalled();
  });

  it('forwards only token, password and passwordConfirmation, untrimmed (AC-6)', async () => {
    adapter.mockResolvedValue(ok);

    await post({ ...valid, token: ' a ', userId: 'u', locale: 'uk' });

    expect(adapter).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledWith({ ...valid, token: ' a ' });
  });
});

describe('confirm route success ends the session (AC-2, AC-7)', () => {
  it('answers 204 with an empty body, then ends the local session once', async () => {
    adapter.mockResolvedValue(ok);

    const response = await post(valid);

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(endSession).toHaveBeenCalledTimes(1);
  });

  it('revokes the returned refresh token after the session is ended (AC-7)', async () => {
    adapter.mockResolvedValue(ok);
    endSession.mockResolvedValue(REFRESH);

    const response = await post(valid);

    expect(response.status).toBe(204);
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith(REFRESH);
    expect(endSession.mock.invocationCallOrder[0]).toBeLessThan(
      revoke.mock.invocationCallOrder[0] as number,
    );
  });

  it('makes no revoke when there is no session row (AC-7)', async () => {
    adapter.mockResolvedValue(ok);
    endSession.mockResolvedValue(null);

    const response = await post(valid);

    expect(response.status).toBe(204);
    expect(revoke).not.toHaveBeenCalled();
  });

  it('answers 204 and makes no revoke when ending the session throws (AC-7)', async () => {
    adapter.mockResolvedValue(ok);
    endSession.mockRejectedValue(new Error('db down'));

    const response = await post(valid);

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(revoke).not.toHaveBeenCalled();
  });

  it('shows nothing of the revoke and exposes no refresh token in the answer (AC-7)', async () => {
    adapter.mockResolvedValue(ok);
    endSession.mockResolvedValue(REFRESH);

    const response = await post(valid);

    const visible = JSON.stringify([await response.text(), [...response.headers.entries()]]);
    expect(visible).not.toContain(REFRESH);
  });
});

describe('confirm route failures leave the session alone (AC-2, AC-3, AC-6, AC-7)', () => {
  it.each([
    [
      '400 field errors',
      {
        ok: false,
        status: 400,
        error: { code: 'validation_failed', fieldErrors: { password: ['password_policy'] } },
      },
    ],
    ['422 expired', { ok: false, status: 422, error: { code: 'password_reset_link_expired' } }],
    ['422 invalid', { ok: false, status: 422, error: { code: 'password_reset_link_invalid' } }],
    ['500 unexpected', { ok: false, status: 500, error: { code: 'unexpected' } }],
  ] satisfies [string, ApiFailure][])(
    'passes %s through as status and body, and calls neither the session end nor the revoke',
    async (_name, failure) => {
      adapter.mockResolvedValue(failure);
      endSession.mockResolvedValue(REFRESH);

      const response = await post(valid);

      expect(response.status).toBe(failure.status);
      expect(await response.json()).toEqual(failure.error);
      expect(endSession).not.toHaveBeenCalled();
      expect(revoke).not.toHaveBeenCalled();
    },
  );
});

describe('confirm route privacy (AC-6)', () => {
  it.each([
    ['204', () => adapter.mockResolvedValue(ok)],
    [
      'a 400',
      () =>
        adapter.mockResolvedValue({
          ok: false,
          status: 400,
          error: { code: 'validation_failed', fieldErrors: { password: ['min_length'] } },
        }),
    ],
    [
      'a 422',
      () =>
        adapter.mockResolvedValue({
          ok: false,
          status: 422,
          error: { code: 'password_reset_link_expired' },
        }),
    ],
    [
      'a 500',
      () => adapter.mockResolvedValue({ ok: false, status: 500, error: { code: 'unexpected' } }),
    ],
  ])('logs nothing and echoes no token or password for %s', async (_name, arrange) => {
    arrange();

    const response = await post(valid);

    const visible = JSON.stringify([await response.text(), [...response.headers.entries()]]);
    expect(visible).not.toContain(TOKEN);
    expect(visible).not.toContain(PASSWORD);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });

  it('logs nothing when the session end throws (AC-6)', async () => {
    adapter.mockResolvedValue(ok);
    endSession.mockRejectedValue(new Error(`db down ${TOKEN}`));

    await post(valid);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
