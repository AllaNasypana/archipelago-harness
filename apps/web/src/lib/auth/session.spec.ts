// @vitest-environment node
import { createHash } from 'node:crypto';
import {
  deleteLockedSession,
  deleteSessionByHash,
  findSessionByHash,
  insertSession,
  withLockedSession,
} from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import {
  createSession,
  endSession,
  getSession,
  getSessionCredentials,
  getSessionState,
  renewSessionCredentials,
  requireSession,
  signOutSession,
} from './session';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));

vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock('@/lib/db/session-repository', () => ({
  insertSession: vi.fn(),
  findSessionByHash: vi.fn(),
  withLockedSession: vi.fn(),
  deleteSessionByHash: vi.fn(),
  deleteLockedSession: vi.fn(),
}));

const { redirect } = await import('next/navigation');

const now = new Date('2026-11-13T10:00:00.000Z');
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const COOKIE = '__Host-session';
const OLD_ID = 'O'.repeat(43);
const input = (offsetMs: number) => ({
  userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  expiresAt: new Date(now.getTime() + offsetMs),
  accessTokenExpiresAt: ACCESS_EXPIRY,
});
const DAY = 86_400_000;
const GRACE = 604_800;
const ACCESS_EXPIRY = new Date(now.getTime() + 900_000);

beforeEach(() => {
  state.jar = fakeCookies();
  vi.mocked(insertSession).mockReset();
  vi.mocked(findSessionByHash).mockReset();
  vi.mocked(withLockedSession).mockReset();
  vi.mocked(deleteSessionByHash).mockReset();
  vi.mocked(deleteLockedSession).mockReset();
  vi.mocked(redirect).mockClear();
});

describe('createSession', () => {
  it.each([
    ['1 day ahead is kept', DAY, 86_400 + GRACE, DAY],
    ['10 days ahead is kept', 10 * DAY, 864_000 + GRACE, 10 * DAY],
    ['31 days ahead is capped at 30 days', 31 * DAY, 2_592_000 + GRACE, 30 * DAY],
    ['1500 ms ahead floors to 1 s', 1500, 1 + GRACE, 1500],
    ['exactly 1000 ms ahead is accepted', 1000, 1 + GRACE, 1000],
  ])(
    'cookie Max-Age is the deadline seconds plus 604 800 (AC-7): %s',
    async (_name, offset, maxAge, storedOffset) => {
      await createSession(input(offset), now);

      const [, , options] = state.jar.setCalls[0] ?? [];
      expect(options).toEqual({ httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge });
      expect(vi.mocked(insertSession).mock.calls[0]?.[0].expiresAt).toEqual(
        new Date(now.getTime() + storedOffset),
      );
    },
  );

  it('writes one cookie whose value is the new identifier; the row stores only its hash (AC-1a)', async () => {
    await createSession(input(DAY), now);

    expect(state.jar.setCalls).toHaveLength(1);
    const [name, id] = state.jar.setCalls[0] ?? [];
    expect(name).toBe(COOKIE);
    expect(id).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const [row] = vi.mocked(insertSession).mock.calls[0] ?? [];
    expect(row).toEqual({
      idHash: sha256(id as string),
      userId: input(0).userId,
      accessToken: 'ACCESS-credential',
      refreshToken: 'REFRESH-credential',
      expiresAt: new Date(now.getTime() + DAY),
      accessTokenExpiresAt: ACCESS_EXPIRY,
    });
    expect(JSON.stringify(vi.mocked(insertSession).mock.calls)).not.toContain(id as string);
  });

  it('never reuses the incoming cookie and replaces its row (AC-1a)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });

    await createSession(input(DAY), now);

    expect(state.jar.setCalls[0]?.[1]).not.toBe(OLD_ID);
    expect(vi.mocked(insertSession).mock.calls[0]?.[1]).toBe(sha256(OLD_ID));
  });

  it.each([
    ['a malformed cookie', 'short'],
    ['no cookie', undefined],
  ])('passes no replaced hash for %s (AC-1a)', async (_name, value) => {
    state.jar = fakeCookies(value === undefined ? {} : { [COOKIE]: value });

    await createSession(input(DAY), now);

    expect(vi.mocked(insertSession).mock.calls[0]?.[1]).toBeUndefined();
  });

  it.each([
    ['999 ms ahead', 999],
    ['now itself', 0],
    ['in the past', -1000],
  ])('rejects a deadline %s with no row and no cookie (AC-1b)', async (_name, offset) => {
    // Control: the same call with a valid deadline succeeds, so the rejection below is the 1 s rule.
    await createSession(input(DAY), now);
    vi.mocked(insertSession).mockClear();
    state.jar = fakeCookies();

    await expect(createSession(input(offset), now)).rejects.toThrow();

    expect(insertSession).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toHaveLength(0);
  });
});

describe('getSession and getSessionCredentials', () => {
  const row = (offset: number) => ({
    idHash: sha256(OLD_ID),
    userId: input(0).userId,
    accessToken: 'ACCESS-credential',
    refreshToken: 'REFRESH-credential',
    expiresAt: new Date(now.getTime() + offset),
    accessTokenExpiresAt: ACCESS_EXPIRY,
    createdAt: now,
  });

  it('returns a view with exactly userId and expiresAt, no credential field (AC-2)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(DAY));

    const view = await getSession(now);

    expect(Object.keys(view ?? {}).sort()).toEqual(['expiresAt', 'userId']);
    expect(findSessionByHash).toHaveBeenCalledWith(sha256(OLD_ID));
  });

  it('returns only the credential pair from getSessionCredentials (AC-2)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(DAY));

    expect(await getSessionCredentials(now)).toEqual({
      state: 'active',
      credentials: {
        accessToken: 'ACCESS-credential',
        refreshToken: 'REFRESH-credential',
        accessTokenExpiresAt: ACCESS_EXPIRY,
      },
    });
  });

  it('keeps credentials out of the Set-Cookie writes (AC-2)', async () => {
    await createSession(input(DAY), now);

    const written = JSON.stringify(state.jar.setCalls);
    expect(written).not.toContain('ACCESS-credential');
    expect(written).not.toContain('REFRESH-credential');
  });

  it('returns absent for no cookie without a database query (AC-4)', async () => {
    state.jar = fakeCookies();
    expect(await getSession(now)).toBeNull();
    expect(await getSessionCredentials(now)).toEqual({ state: 'absent' });
    expect(findSessionByHash).not.toHaveBeenCalled();
  });

  it.each([
    ['an empty value', ''],
    ['42 characters', 'A'.repeat(42)],
    ['44 characters', 'A'.repeat(44)],
    ['bad characters', `${'A'.repeat(42)}+`],
  ])('returns null / ended for %s without a database query (AC-4)', async (_name, value) => {
    state.jar = fakeCookies({ [COOKIE]: value });
    expect(await getSession(now)).toBeNull();
    expect(await getSessionCredentials(now)).toEqual({ state: 'ended' });
    expect(findSessionByHash).not.toHaveBeenCalled();
  });

  it('returns ended for a well-formed cookie with no row (AC-4)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(null);
    expect(await getSession(now)).toBeNull();
    expect(await getSessionCredentials(now)).toEqual({ state: 'ended' });
  });

  it.each([
    ['now equals the deadline', 0, 'ended'],
    ['the deadline has passed', -1, 'ended'],
    ['one millisecond before the deadline', 1, 'active'],
  ])('returns the lookup state when %s (AC-4)', async (_name, offset, expected) => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(offset));
    expect((await getSessionCredentials(now)).state).toBe(expected);
    expect(await getSession(now)).toEqual(
      expected === 'active' ? { userId: input(0).userId, expiresAt: row(offset).expiresAt } : null,
    );
  });

  it('rejects when the repository rejects, writing no cookie (AC-3c)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    const failure = new Error('db down');
    vi.mocked(findSessionByHash).mockRejectedValue(failure);

    await expect(getSession(now)).rejects.toBe(failure);
    await expect(getSessionCredentials(now)).rejects.toBe(failure);
    await expect(requireSession('en')).rejects.toBe(failure);
    expect(state.jar.setCalls).toHaveLength(0);
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe('requireSession', () => {
  it('redirects to the clear route with the locale when there is no session (AC-3d)', async () => {
    await expect(requireSession('uk')).rejects.toThrow();

    expect(redirect).toHaveBeenCalledWith('/api/session/clear?locale=uk');
  });

  it('resolves to the view without redirecting when the session is valid (AC-3d)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue({
      idHash: sha256(OLD_ID),
      userId: input(0).userId,
      accessToken: 'a',
      refreshToken: 'r',
      accessTokenExpiresAt: null,
      expiresAt: new Date(Date.now() + DAY),
      createdAt: new Date(),
    });

    const view = await requireSession('en');

    expect(view.userId).toBe(input(0).userId);
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe('renewSessionCredentials and endSession wiring', () => {
  it.each([
    ['no cookie', undefined],
    ['a malformed cookie', 'bad'],
  ])('renew returns null for %s without locking or renewing (AC-6)', async (_name, value) => {
    state.jar = fakeCookies(value === undefined ? {} : { [COOKIE]: value });
    const renew = vi.fn();

    expect(await renewSessionCredentials(renew, now)).toBeNull();
    expect(renew).not.toHaveBeenCalled();
    expect(withLockedSession).not.toHaveBeenCalled();
  });

  it('end clears the cookie even when the cookie is malformed and deletes nothing (AC-3b)', async () => {
    state.jar = fakeCookies({ [COOKIE]: 'bad' });

    await endSession();

    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls[0]).toEqual([
      COOKIE,
      '',
      { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
    ]);
  });
});

describe('signOutSession', () => {
  const clearing = [
    COOKIE,
    '',
    { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
  ];

  it('deletes by the hash of the cookie value, returns the token and clears the cookie (AC-2)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(deleteLockedSession).mockResolvedValue('THE-REFRESH');

    expect(await signOutSession()).toBe('THE-REFRESH');

    expect(deleteLockedSession).toHaveBeenCalledExactlyOnceWith(sha256(OLD_ID));
    expect(state.jar.setCalls).toEqual([clearing]);
  });

  it('returns null and clears the cookie when no row was deleted (AC-2)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(deleteLockedSession).mockResolvedValue(null);

    expect(await signOutSession()).toBeNull();

    expect(state.jar.setCalls).toEqual([clearing]);
  });

  it.each([
    ['no cookie', undefined],
    ['a malformed cookie', 'bad'],
  ])(
    'with %s calls no repository, returns null and clears the cookie (AC-4)',
    async (_name, value) => {
      state.jar = fakeCookies(value === undefined ? {} : { [COOKIE]: value });

      expect(await signOutSession()).toBeNull();

      expect(deleteLockedSession).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([clearing]);
    },
  );

  it('clears the cookie and re-throws the same error when the repository rejects (AC-4)', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    const failure = new Error('db down');
    vi.mocked(deleteLockedSession).mockRejectedValue(failure);

    await expect(signOutSession()).rejects.toBe(failure);

    expect(state.jar.setCalls).toEqual([clearing]);
  });
});

describe('dismissal cookie lifecycle (AC-5, AC-6)', () => {
  const BANNER = 'unverified_banner_dismissed';
  const bannerClear = [
    BANNER,
    '',
    { httpOnly: true, secure: false, sameSite: 'lax', path: '/', maxAge: 0 },
  ];
  const sessionClear = [
    COOKIE,
    '',
    { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
  ];
  const withBanner = (extra: Record<string, string> = {}) =>
    fakeCookies({ [BANNER]: '1', ...extra });

  it('createSession writes the session cookie, then expires a present dismissal cookie (AC-5)', async () => {
    state.jar = withBanner();

    await createSession(input(DAY), now);

    expect(state.jar.setCalls).toEqual([
      [
        COOKIE,
        expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
        { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 86_400 + GRACE },
      ],
      bannerClear,
    ]);
  });

  it('createSession writes no cookie at all when the insert rejects (AC-5)', async () => {
    state.jar = withBanner({ [COOKIE]: OLD_ID });
    vi.mocked(insertSession).mockRejectedValue(new Error('db down'));

    await expect(createSession(input(DAY), now)).rejects.toThrow('db down');

    expect(state.jar.setCalls).toEqual([]);
  });

  it('createSession writes no cookie when the deadline is refused, dismissal present (AC-5)', async () => {
    state.jar = withBanner();

    await expect(createSession(input(500), now)).rejects.toThrow();

    expect(state.jar.setCalls).toEqual([]);
  });

  it('endSession expires the dismissal cookie, then the session cookie (AC-5)', async () => {
    state.jar = withBanner({ [COOKIE]: OLD_ID });

    await endSession();

    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(OLD_ID));
    expect(state.jar.setCalls).toEqual([bannerClear, sessionClear]);
  });

  it('endSession with no session cookie still expires both (AC-5)', async () => {
    state.jar = withBanner();

    await endSession();

    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([bannerClear, sessionClear]);
  });

  it('endSession writes nothing when the row delete rejects: the session keeps its dismissal (AC-5)', async () => {
    state.jar = withBanner({ [COOKIE]: OLD_ID });
    const failure = new Error('db down');
    vi.mocked(deleteSessionByHash).mockRejectedValue(failure);

    await expect(endSession()).rejects.toBe(failure);

    expect(state.jar.setCalls).toEqual([]);
  });

  it('signOutSession expires the dismissal cookie, then the session cookie (AC-5)', async () => {
    state.jar = withBanner({ [COOKIE]: OLD_ID });
    vi.mocked(deleteLockedSession).mockResolvedValue('THE-REFRESH');

    expect(await signOutSession()).toBe('THE-REFRESH');

    expect(state.jar.setCalls).toEqual([bannerClear, sessionClear]);
  });

  it('signOutSession expires both cookies and rethrows when the repository rejects (AC-5)', async () => {
    state.jar = withBanner({ [COOKIE]: OLD_ID });
    const failure = new Error('db down');
    vi.mocked(deleteLockedSession).mockRejectedValue(failure);

    await expect(signOutSession()).rejects.toBe(failure);

    expect(state.jar.setCalls).toEqual([bannerClear, sessionClear]);
  });

  it('signOutSession with no session cookie still expires both (AC-5)', async () => {
    state.jar = withBanner();

    expect(await signOutSession()).toBeNull();

    expect(state.jar.setCalls).toEqual([bannerClear, sessionClear]);
  });

  it('writes the dismissal clear nowhere else: getSession and renew leave the jar untouched (AC-5)', async () => {
    state.jar = withBanner({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    await getSession(now);
    await getSessionCredentials(now);
    await getSessionState(now);

    expect(state.jar.setCalls).toEqual([]);
  });
});

describe('getSessionState (AC-6)', () => {
  const row = (offset: number) => ({
    idHash: sha256(OLD_ID),
    userId: input(0).userId,
    accessToken: 'ACCESS-credential',
    refreshToken: 'REFRESH-credential',
    expiresAt: new Date(now.getTime() + offset),
    accessTokenExpiresAt: ACCESS_EXPIRY,
    createdAt: now,
  });

  it('is absent without a session cookie and makes no database call', async () => {
    expect(await getSessionState(now)).toBe('absent');
    expect(findSessionByHash).not.toHaveBeenCalled();
  });

  it('is ended for a malformed cookie without a database call', async () => {
    state.jar = fakeCookies({ [COOKIE]: 'bad' });

    expect(await getSessionState(now)).toBe('ended');
    expect(findSessionByHash).not.toHaveBeenCalled();
  });

  it('is ended for a well-formed cookie with no row', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    expect(await getSessionState(now)).toBe('ended');
    expect(findSessionByHash).toHaveBeenCalledWith(sha256(OLD_ID));
  });

  it.each([
    ['now equals the deadline', 0, 'ended'],
    ['the deadline has passed', -1, 'ended'],
    ['one millisecond before the deadline', 1, 'active'],
  ])('is the lookup state when %s', async (_name, offset, expected) => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(offset));

    expect(await getSessionState(now)).toBe(expected);
  });

  it('returns only the state string, never the row or a credential', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(DAY));

    const result = await getSessionState(now);

    expect(typeof result).toBe('string');
    expect(JSON.stringify(result)).not.toContain('credential');
  });

  it('rejects when the repository rejects, writing no cookie', async () => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    const failure = new Error('db down');
    vi.mocked(findSessionByHash).mockRejectedValue(failure);

    await expect(getSessionState(now)).rejects.toBe(failure);
    expect(state.jar.setCalls).toEqual([]);
  });
});
