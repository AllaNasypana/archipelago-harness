// @vitest-environment node
import { renewSessionCredentials, getSessionCredentials } from '@/lib/auth/session';
import { getLiveAccessToken, getUnrenewedAccessToken } from './live-access-token';
import { refreshSession } from './refresh-session';

vi.mock('@/lib/auth/session', () => ({
  getSessionCredentials: vi.fn(),
  renewSessionCredentials: vi.fn(),
}));
vi.mock('./refresh-session', () => ({ refreshSession: vi.fn() }));

const lookup = vi.mocked(getSessionCredentials);
const renew = vi.mocked(renewSessionCredentials);

const now = new Date('2026-11-15T10:00:00.000Z');
const active = (expiresInMs: number | null, accessToken = 'ACCESS') => ({
  state: 'active' as const,
  credentials: {
    accessToken,
    refreshToken: 'REFRESH',
    accessTokenExpiresAt: expiresInMs === null ? null : new Date(now.getTime() + expiresInMs),
  },
});
const failure = (status: number, code: string) => ({ ok: false as const, status, error: { code } });

beforeEach(() => {
  lookup.mockReset();
  renew.mockReset();
  vi.mocked(refreshSession).mockReset();
});

describe('getLiveAccessToken', () => {
  it('returns session_missing for an absent session without renewing (AC-4)', async () => {
    lookup.mockResolvedValue({ state: 'absent' } as never);

    expect(await getLiveAccessToken(now)).toEqual(failure(401, 'session_missing'));
    expect(renew).not.toHaveBeenCalled();
  });

  it('returns session_expired for an ended session without renewing (AC-4)', async () => {
    lookup.mockResolvedValue({ state: 'ended' } as never);

    expect(await getLiveAccessToken(now)).toEqual(failure(401, 'session_expired'));
    expect(renew).not.toHaveBeenCalled();
  });

  it('returns a fresh token (30 s or more left) without taking the renewal lock (AC-1)', async () => {
    lookup.mockResolvedValue(active(30_000) as never);

    expect(await getLiveAccessToken(now)).toEqual({ ok: true, data: 'ACCESS' });
    expect(renew).not.toHaveBeenCalled();
  });

  it.each([
    ['fewer than 30 s left', 29_999],
    ['an unknown expiry', null],
  ])(
    'renews once through refreshSession for %s and returns the new token (AC-1)',
    async (_name, left) => {
      lookup.mockResolvedValue(active(left) as never);
      renew.mockResolvedValue({
        ok: true,
        data: { accessToken: 'NEW', refreshToken: 'R2', accessTokenExpiresAt: new Date() },
      } as never);

      expect(await getLiveAccessToken(now)).toEqual({ ok: true, data: 'NEW' });
      expect(renew).toHaveBeenCalledTimes(1);
      expect(renew.mock.calls[0]?.[0]).toBe(refreshSession);
    },
  );

  it('maps a vanished or ended row at the locked re-read (null) to session_expired (AC-6)', async () => {
    lookup.mockResolvedValue(active(null) as never);
    renew.mockResolvedValue(null);

    expect(await getLiveAccessToken(now)).toEqual(failure(401, 'session_expired'));
  });

  it.each([
    ['session_invalid', failure(401, 'session_invalid')],
    ['session_expired', failure(401, 'session_expired')],
    ['unexpected', failure(500, 'unexpected')],
  ])('passes the renewal failure %s through (AC-2, AC-3)', async (_name, result) => {
    lookup.mockResolvedValue(active(null) as never);
    renew.mockResolvedValue(result as never);

    expect(await getLiveAccessToken(now)).toEqual(result);
  });

  it('turns a rejected renewal (a database or lock timeout) into unexpected, ending nothing (AC-3)', async () => {
    lookup.mockResolvedValue(active(null) as never);
    renew.mockRejectedValue(new Error('Transaction API error: timeout'));

    expect(await getLiveAccessToken(now)).toEqual(failure(500, 'unexpected'));
  });
});

describe('getUnrenewedAccessToken (SES-02)', () => {
  it.each([
    ['absent', 'session_missing'],
    ['ended', 'session_expired'],
  ])('maps an %s session to %s', async (state, code) => {
    lookup.mockResolvedValue({ state } as never);

    expect(await getUnrenewedAccessToken(now)).toEqual(failure(401, code));
  });

  it.each([
    ['30 s left', 30_000, 'ACCESS'],
    ['fewer than 30 s left', 29_999, null],
    ['an expired token', -1, null],
    ['an unknown expiry', null, null],
  ])('never renews: %s', async (_name, left, data) => {
    lookup.mockResolvedValue(active(left) as never);

    expect(await getUnrenewedAccessToken(now)).toEqual({ ok: true, data });
    expect(renew).not.toHaveBeenCalled();
  });
});
