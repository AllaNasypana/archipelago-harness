// @vitest-environment node
import { createHash } from 'node:crypto';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import {
  createSession,
  endSession,
  getSession,
  getSessionCredentials,
  replaceSessionCredentials,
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
const input = (offsetMs: number, suffix = '') => ({
  userId: USER,
  accessToken: `ACCESS${suffix}`,
  refreshToken: `REFRESH${suffix}`,
  expiresAt: new Date(now.getTime() + offsetMs),
});

interface Row {
  id_hash: string;
  user_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: Date;
  created_at: Date;
}
const rows = () =>
  getPrisma().$queryRawUnsafe<Row[]>('SELECT * FROM "bff"."session" ORDER BY created_at');
const cookieValue = () => state.jar.setCalls.at(-1)?.[1] as string;

/** Creates a session and returns its identifier, leaving a fresh jar that carries it. */
async function sessionCookie(offsetMs = DAY, suffix = ''): Promise<string> {
  state.jar = fakeCookies();
  await createSession(input(offsetMs, suffix), now);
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

  it('has exactly the six spec columns (AC-1a)', async () => {
    const columns = await getPrisma().$queryRawUnsafe<{ column_name: string }[]>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'bff' AND table_name = 'session' ORDER BY column_name`,
    );

    expect(columns.map((c) => c.column_name)).toEqual([
      'access_token',
      'created_at',
      'expires_at',
      'id_hash',
      'refresh_token',
      'user_id',
    ]);
  });
});

describe('replaceSessionCredentials (integration)', () => {
  it('changes only the two credentials of a valid session and writes no cookie (AC-1c)', async () => {
    await sessionCookie(DAY, '-1');
    const [before] = await rows();

    const replaced = await replaceSessionCredentials(
      { accessToken: 'ACCESS-2', refreshToken: 'REFRESH-2' },
      now,
    );

    const [after] = await rows();
    expect(replaced).toBe(true);
    expect(after).toEqual({ ...before, access_token: 'ACCESS-2', refresh_token: 'REFRESH-2' });
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it.each([
    ['no cookie', () => ({})],
    ['a malformed cookie', () => ({ [COOKIE]: 'bad' })],
    ['an unknown hash', () => ({ [COOKIE]: 'U'.repeat(43) })],
  ])('reports false for %s and writes nothing (AC-1c)', async (_name, cookies) => {
    await sessionCookie();
    const before = await rows();
    state.jar = fakeCookies(cookies());

    expect(await replaceSessionCredentials({ accessToken: 'x', refreshToken: 'y' }, now)).toBe(
      false,
    );

    expect(await rows()).toEqual(before);
  });

  it('reports false for an expired row (now = deadline) and leaves it unchanged (AC-1c)', async () => {
    await sessionCookie(DAY);
    const before = await rows();

    const replaced = await replaceSessionCredentials(
      { accessToken: 'x', refreshToken: 'y' },
      new Date(now.getTime() + DAY),
    );

    expect(replaced).toBe(false);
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
      accessToken: 'ACCESS',
      refreshToken: 'REFRESH',
    });
  });

  it('returns null when now equals the deadline (AC-3a)', async () => {
    await sessionCookie(DAY);

    expect(await getSession(new Date(now.getTime() + DAY))).toBeNull();
    expect(await getSessionCredentials(new Date(now.getTime() + DAY))).toBeNull();
  });

  it('returns null for an unknown hash and for a deleted row (AC-3a)', async () => {
    state.jar = fakeCookies({ [COOKIE]: 'U'.repeat(43) });
    expect(await getSession(now)).toBeNull();

    const id = await sessionCookie();
    await endSession();
    state.jar = fakeCookies({ [COOKIE]: id });
    expect(await getSession(now)).toBeNull();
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
