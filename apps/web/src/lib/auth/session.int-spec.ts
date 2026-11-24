// @vitest-environment node
import { createHash } from 'node:crypto';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { getLiveAccessToken } from '@/lib/api/live-access-token';
import {
  createSession,
  endSession,
  getSession,
  getSessionCredentials,
  getSessionState,
  renewSessionCredentials,
  signOutSession,
} from './session';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));

const COOKIE = '__Host-session';
const now = new Date('2026-11-13T10:00:00.000Z');
const DAY = 86_400_000;
const USER = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const input = (offsetMs: number, suffix = '', accessAheadMs = 900_000) => ({
  userId: USER,
  accessToken: `ACCESS${suffix}`,
  refreshToken: `REFRESH${suffix}`,
  expiresAt: new Date(now.getTime() + offsetMs),
  accessTokenExpiresAt: new Date(now.getTime() + accessAheadMs),
});

interface Row {
  id_hash: string;
  user_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: Date;
  access_token_expires_at: Date | null;
  created_at: Date;
}
const rows = () =>
  getPrisma().$queryRawUnsafe<Row[]>('SELECT * FROM "bff"."session" ORDER BY created_at');
const cookieValue = () => state.jar.setCalls.find(([name]) => name === COOKIE)?.[1] as string;

/** Creates a session and returns its identifier, leaving a fresh jar that carries it. */
async function sessionCookie(
  offsetMs = DAY,
  suffix = '',
  accessAheadMs = 900_000,
): Promise<string> {
  state.jar = fakeCookies();
  await createSession(input(offsetMs, suffix, accessAheadMs), now);
  const id = cookieValue();
  state.jar = fakeCookies({ [COOKIE]: id });
  return id;
}

beforeEach(async () => {
  state.jar = fakeCookies();
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('createSession (integration)', () => {
  it('stores one row under the SHA-256 of the cookie value and nowhere the raw id (AC-1a)', async () => {
    await createSession(input(10 * DAY), now);

    const id = cookieValue();
    const stored = await rows();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.id_hash).toBe(sha256(id));
    expect(JSON.stringify(stored)).not.toContain(id);
  });

  it('stores the capped deadline and the given user (AC-1a)', async () => {
    await createSession(input(31 * DAY), now);

    const [row] = await rows();
    expect(row?.expires_at).toEqual(new Date(now.getTime() + 30 * DAY));
    expect(row?.user_id).toBe(USER);
  });

  it('removes the row of a prior session cookie and adds the new one (AC-1a)', async () => {
    const oldId = await sessionCookie();

    await createSession(input(DAY, '-new'), now);

    const stored = await rows();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.id_hash).toBe(sha256(cookieValue()));
    expect(stored[0]?.id_hash).not.toBe(sha256(oldId));
  });

  it('keeps the old session when the new deadline is rejected (AC-1b)', async () => {
    await sessionCookie();

    await expect(createSession(input(500), now)).rejects.toThrow();

    expect(await rows()).toHaveLength(1);
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it('stores the access token expiry and an unchanged capped deadline (AC-7)', async () => {
    await createSession(input(31 * DAY, '', 600_000), now);
    const [row] = await rows();
    expect(row?.access_token_expires_at).toEqual(new Date(now.getTime() + 600_000));
    expect(row?.expires_at).toEqual(new Date(now.getTime() + 30 * DAY));
  });

  it('has a nullable access_token_expires_at column (AC-7, migration)', async () => {
    const [column] = await getPrisma().$queryRawUnsafe<{ is_nullable: string }[]>(
      `SELECT is_nullable FROM information_schema.columns
       WHERE table_schema = 'bff' AND table_name = 'session' AND column_name = 'access_token_expires_at'`,
    );
    expect(column?.is_nullable).toBe('YES');
  });

  it('has exactly the seven columns, the new one nullable (AC-7, migration)', async () => {
    const columns = await getPrisma().$queryRawUnsafe<{ column_name: string }[]>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'bff' AND table_name = 'session' ORDER BY column_name`,
    );

    expect(columns.map((c) => c.column_name)).toEqual([
      'access_token',
      'access_token_expires_at',
      'created_at',
      'expires_at',
      'id_hash',
      'refresh_token',
      'user_id',
    ]);
  });
});

const newPair = (suffix = '-NEW') => ({
  ok: true as const,
  data: {
    accessToken: `ACCESS${suffix}`,
    refreshToken: `REFRESH${suffix}`,
    accessTokenExpiresAt: new Date(now.getTime() + 900_000),
  },
});
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('renewSessionCredentials (integration)', () => {
  it.each([
    ['an access expiry 10 s ahead', 10_000],
    ['an access expiry 29 999 ms ahead', 29_999],
  ])(
    'renews with the stored refresh token and saves the pair and expiry for %s (AC-1, AC-7)',
    async (_name, ahead) => {
      await sessionCookie(DAY, '', ahead);
      const [before] = await rows();
      const renew = vi.fn(async () => newPair());

      const result = await renewSessionCredentials(renew, now);

      expect(renew).toHaveBeenCalledExactlyOnceWith('REFRESH');
      expect(result).toEqual(newPair());
      const [after] = await rows();
      expect(after).toEqual({
        ...before,
        access_token: 'ACCESS-NEW',
        refresh_token: 'REFRESH-NEW',
        access_token_expires_at: new Date(now.getTime() + 900_000),
      });
      expect(after?.expires_at).toEqual(before?.expires_at);
      expect(state.jar.setCalls).toHaveLength(0);
    },
  );

  it('renews a row whose access expiry is null (AC-1, AC-7)', async () => {
    await sessionCookie(DAY);
    await getPrisma().$executeRawUnsafe(
      'UPDATE "bff"."session" SET access_token_expires_at = NULL',
    );
    const renew = vi.fn(async () => newPair());

    await renewSessionCredentials(renew, now);

    expect(renew).toHaveBeenCalledTimes(1);
    expect((await rows())[0]?.access_token).toBe('ACCESS-NEW');
  });

  it('does not renew a row with 30 s or more left and returns its credentials (AC-1)', async () => {
    await sessionCookie(DAY, '', 30_000);
    const before = await rows();
    const renew = vi.fn();

    const result = await renewSessionCredentials(renew, now);

    expect(renew).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: true, data: { accessToken: 'ACCESS' } });
    expect(await rows()).toEqual(before);
  });

  it('saves nothing when renew returns a failure and returns that failure (AC-3)', async () => {
    await sessionCookie(DAY, '', 10_000);
    const before = await rows();
    const failure = { ok: false as const, status: 500, error: { code: 'unexpected' } };

    expect(await renewSessionCredentials(async () => failure, now)).toBe(failure);
    expect(await rows()).toEqual(before);
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it('serializes two concurrent renewals: renew is called once and both get the new token (AC-6)', async () => {
    await sessionCookie(DAY, '', 10_000);
    const renew = vi.fn(async () => {
      await sleep(100);
      return newPair();
    });

    const [first, second] = await Promise.all([
      renewSessionCredentials(renew, now),
      renewSessionCredentials(renew, now),
    ]);

    expect(renew).toHaveBeenCalledTimes(1);
    expect(first).toMatchObject({ ok: true, data: { accessToken: 'ACCESS-NEW' } });
    expect(second).toMatchObject({ ok: true, data: { accessToken: 'ACCESS-NEW' } });
    const [row] = await rows();
    expect(row?.access_token).toBe('ACCESS-NEW');
    expect(row?.refresh_token).toBe('REFRESH-NEW');
    expect(row?.access_token_expires_at).toEqual(new Date(now.getTime() + 900_000));
    expect(row?.expires_at).toEqual(new Date(now.getTime() + DAY));
  });

  it('returns null with no renew call and no write when the row was deleted before the locked re-read (AC-6)', async () => {
    await sessionCookie(DAY, '', 10_000);
    await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
    const renew = vi.fn();

    expect(await renewSessionCredentials(renew, now)).toBeNull();
    expect(renew).not.toHaveBeenCalled();
    expect(await rows()).toHaveLength(0);
  });

  it('returns null with no renew call and no write when expires_at is at or before now (AC-6)', async () => {
    await sessionCookie(DAY, '', 10_000);
    const before = await rows();
    const renew = vi.fn();

    expect(await renewSessionCredentials(renew, new Date(now.getTime() + DAY))).toBeNull();
    expect(renew).not.toHaveBeenCalled();
    expect(await rows()).toEqual(before);
  });

  it.each([
    ['no cookie', () => ({})],
    ['a malformed cookie', () => ({ [COOKIE]: 'bad' })],
    ['an unknown hash', () => ({ [COOKIE]: 'U'.repeat(43) })],
  ])('returns null for %s and writes nothing (AC-6)', async (_name, cookies) => {
    await sessionCookie(DAY, '', 10_000);
    const before = await rows();
    state.jar = fakeCookies(cookies());
    const renew = vi.fn();

    expect(await renewSessionCredentials(renew, now)).toBeNull();
    expect(renew).not.toHaveBeenCalled();
    expect(await rows()).toEqual(before);
  });
});

describe('getSession (integration)', () => {
  it('returns the view one millisecond before the deadline and the stored pair (AC-3a)', async () => {
    await sessionCookie(DAY);
    const justBefore = new Date(now.getTime() + DAY - 1);

    expect(await getSession(justBefore)).toEqual({
      userId: USER,
      expiresAt: new Date(now.getTime() + DAY),
    });
    expect(await getSessionCredentials(justBefore)).toEqual({
      state: 'active',
      credentials: {
        accessToken: 'ACCESS',
        refreshToken: 'REFRESH',
        accessTokenExpiresAt: new Date(now.getTime() + 900_000),
      },
    });
  });

  it('returns null when now equals the deadline (AC-3a)', async () => {
    await sessionCookie(DAY);

    expect(await getSession(new Date(now.getTime() + DAY))).toBeNull();
    expect(await getSessionCredentials(new Date(now.getTime() + DAY))).toEqual({ state: 'ended' });
  });

  it('returns null for an unknown hash and for a deleted row (AC-3a)', async () => {
    state.jar = fakeCookies({ [COOKIE]: 'U'.repeat(43) });
    expect(await getSession(now)).toBeNull();

    const id = await sessionCookie();
    await endSession();
    state.jar = fakeCookies({ [COOKIE]: id });
    expect(await getSession(now)).toBeNull();
    expect(await getSessionCredentials(now)).toEqual({ state: 'ended' });
  });
});

describe('endSession (integration)', () => {
  it('deletes the row and clears the cookie with every attribute (AC-3b)', async () => {
    await sessionCookie();
    await endSession();

    expect(await rows()).toHaveLength(0);
    expect(state.jar.setCalls).toEqual([
      [COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 }],
    ]);
  });

  it.each([
    ['no cookie', () => ({})],
    ['a malformed cookie', () => ({ [COOKIE]: 'bad' })],
    ['an unknown hash', () => ({ [COOKIE]: 'U'.repeat(43) })],
  ])(
    'with %s resolves, clears the cookie and leaves other rows (AC-3b)',
    async (_name, cookies) => {
      await sessionCookie();
      const before = await rows();
      state.jar = fakeCookies(cookies());

      await expect(endSession()).resolves.toBeUndefined();

      expect(state.jar.setCalls).toEqual([
        [COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 }],
      ]);
      expect(await rows()).toEqual(before);
    },
  );
});

const CLEARING = [
  COOKIE,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('signOutSession (integration)', () => {
  it('waits for an in-flight renewal and returns the rotated refresh token (AC-3)', async () => {
    const id = await sessionCookie(DAY, '', 10_000);
    const lockHeld = deferred();
    const release = deferred();
    const renew = vi.fn(async () => {
      lockHeld.resolve();
      await release.promise;
      return newPair('-NEW');
    });
    const renewing = renewSessionCredentials(renew, now);
    await lockHeld.promise;
    state.jar = fakeCookies({ [COOKIE]: id });

    let settled = false;
    const signingOut = signOutSession().finally(() => {
      settled = true;
    });
    signingOut.catch(() => undefined); // reported through `outcome` below
    // Always release the lock, so a failing assertion cannot leave the transaction open.
    const outcome = await (async () => {
      try {
        await sleep(300);
        expect(settled).toBe(false);
      } finally {
        release.resolve();
      }
      return signingOut;
    })().then(
      (token) => ({ token }),
      (error: unknown) => ({ error }),
    );
    await renewing;

    expect(outcome).toEqual({ token: 'REFRESH-NEW' });
    expect(await rows()).toHaveLength(0);
    expect(state.jar.setCalls).toEqual([CLEARING]);
  });

  it('makes a renewal that was already in flight return null with no renew call (AC-3)', async () => {
    const id = await sessionCookie(DAY, '', 10_000);

    await signOutSession();
    state.jar = fakeCookies({ [COOKIE]: id });
    const renew = vi.fn();

    expect(await renewSessionCredentials(renew, now)).toBeNull();
    expect(renew).not.toHaveBeenCalled();
  });

  it('makes getLiveAccessToken answer session_expired without calling the api (AC-3)', async () => {
    const id = await sessionCookie(DAY, '', 10_000);
    await signOutSession();
    state.jar = fakeCookies({ [COOKIE]: id });
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchMock);

    try {
      expect(await getLiveAccessToken(now)).toEqual({
        ok: false,
        status: 401,
        error: { code: 'session_expired' },
      });
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('deletes a lapsed row too and returns its refresh token (AC-3)', async () => {
    await sessionCookie(DAY);
    await getPrisma().$executeRawUnsafe(
      `UPDATE "bff"."session" SET expires_at = now() - interval '1 day'`,
    );

    expect(await signOutSession()).toBe('REFRESH');

    expect(await rows()).toHaveLength(0);
    expect(state.jar.setCalls).toEqual([CLEARING]);
  });

  it.each([
    ['no cookie', () => ({})],
    ['an unknown hash', () => ({ [COOKIE]: 'U'.repeat(43) })],
  ])(
    'with %s returns null, clears the cookie and leaves other rows (AC-3)',
    async (_name, cookies) => {
      await sessionCookie();
      const before = await rows();
      state.jar = fakeCookies(cookies());

      expect(await signOutSession()).toBeNull();

      expect(state.jar.setCalls).toEqual([CLEARING]);
      expect(await rows()).toEqual(before);
    },
  );
});

describe('dismissal cookie and session state (integration)', () => {
  const BANNER = 'unverified_banner_dismissed';
  const bannerClear = [
    BANNER,
    '',
    { httpOnly: true, secure: false, sameSite: 'lax', path: '/', maxAge: 0 },
  ];
  const withBanner = (jar: Record<string, string> = {}) => fakeCookies({ [BANNER]: '1', ...jar });

  it('createSession stores the row, writes the session cookie, then expires the dismissal (AC-5)', async () => {
    state.jar = withBanner();

    await createSession(input(DAY), now);

    expect(await rows()).toHaveLength(1);
    expect(state.jar.setCalls).toEqual([
      [COOKIE, cookieValue(), expect.objectContaining({ httpOnly: true, secure: true })],
      bannerClear,
    ]);
  });

  it('createSession without a dismissal cookie writes only the session cookie (AC-5)', async () => {
    await createSession(input(DAY), now);

    expect(state.jar.setCalls).toHaveLength(1);
    expect(state.jar.setCalls[0]?.[0]).toBe(COOKIE);
  });

  it('endSession deletes the row, expires the dismissal, then the session cookie (AC-5)', async () => {
    const id = await sessionCookie();
    state.jar = withBanner({ [COOKIE]: id });

    await endSession();

    expect(await rows()).toHaveLength(0);
    expect(state.jar.setCalls).toEqual([bannerClear, CLEARING]);
  });

  it('endSession without a dismissal cookie writes only the session clear (AC-5)', async () => {
    const id = await sessionCookie();
    state.jar = fakeCookies({ [COOKIE]: id });

    await endSession();

    expect(state.jar.setCalls).toEqual([CLEARING]);
  });

  it('signOutSession deletes the row, expires the dismissal, then the session cookie (AC-5)', async () => {
    const id = await sessionCookie();
    state.jar = withBanner({ [COOKIE]: id });

    expect(await signOutSession()).toBe('REFRESH');

    expect(await rows()).toHaveLength(0);
    expect(state.jar.setCalls).toEqual([bannerClear, CLEARING]);
  });

  it('signOutSession without a dismissal cookie writes only the session clear (AC-5)', async () => {
    const id = await sessionCookie();
    state.jar = fakeCookies({ [COOKIE]: id });

    await signOutSession();

    expect(state.jar.setCalls).toEqual([CLEARING]);
  });

  it('getSessionState is absent without a session cookie (AC-6)', async () => {
    expect(await getSessionState(now)).toBe('absent');
  });

  it('getSessionState is active for a live row and ended for a lapsed one (AC-6)', async () => {
    await sessionCookie(DAY);

    expect(await getSessionState(new Date(now.getTime() + DAY - 1))).toBe('active');
    expect(await getSessionState(new Date(now.getTime() + DAY))).toBe('ended');
  });

  it('getSessionState is ended for a deleted row and an unknown hash (AC-6)', async () => {
    const id = await sessionCookie();
    await endSession();
    state.jar = fakeCookies({ [COOKIE]: id });
    expect(await getSessionState(now)).toBe('ended');

    state.jar = fakeCookies({ [COOKIE]: 'U'.repeat(43) });
    expect(await getSessionState(now)).toBe('ended');
  });

  it('getSessionState writes nothing and changes no row (AC-6)', async () => {
    await sessionCookie(DAY);
    const before = await rows();

    await getSessionState(now);

    expect(state.jar.setCalls).toEqual([]);
    expect(await rows()).toEqual(before);
  });
});
