// @vitest-environment node
import { createHash } from 'node:crypto';
import {
  deleteSessionByHash,
  findSessionByHash,
  insertSession,
  updateSessionCredentials,
} from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import {
  createSession,
  endSession,
  getSession,
  getSessionCredentials,
  replaceSessionCredentials,
  requireSession,
} from './session';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));

vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock('@/lib/db/session-repository', () => ({
  insertSession: vi.fn(),
  findSessionByHash: vi.fn(),
  updateSessionCredentials: vi.fn(),
  deleteSessionByHash: vi.fn(),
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
});
const DAY = 86_400_000;

beforeEach(() => {
  state.jar = fakeCookies();
  vi.mocked(insertSession).mockReset();
  vi.mocked(findSessionByHash).mockReset();
  vi.mocked(updateSessionCredentials).mockReset();
  vi.mocked(deleteSessionByHash).mockReset();
  vi.mocked(redirect).mockClear();
});

describe('createSession', () => {
  it.each([
    ['10 days ahead is kept', 10 * DAY, 864_000, 10 * DAY],
    ['31 days ahead is capped at 30 days', 31 * DAY, 2_592_000, 30 * DAY],
    ['1500 ms ahead floors to 1 s', 1500, 1, 1500],
    ['exactly 1000 ms ahead is accepted', 1000, 1, 1000],
  ])('%s (AC-1a, AC-1b)', async (_name, offset, maxAge, storedOffset) => {
    await createSession(input(offset), now);

    const [, , options] = state.jar.setCalls[0] ?? [];
    expect(options).toEqual({ httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge });
    expect(vi.mocked(insertSession).mock.calls[0]?.[0].expiresAt).toEqual(
      new Date(now.getTime() + storedOffset),
    );
  });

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
      accessToken: 'ACCESS-credential',
      refreshToken: 'REFRESH-credential',
    });
  });

  it('keeps credentials out of the Set-Cookie writes (AC-2)', async () => {
    await createSession(input(DAY), now);

    const written = JSON.stringify(state.jar.setCalls);
    expect(written).not.toContain('ACCESS-credential');
    expect(written).not.toContain('REFRESH-credential');
  });

  it.each([
    ['no cookie', undefined],
    ['an empty value', ''],
    ['42 characters', 'A'.repeat(42)],
    ['44 characters', 'A'.repeat(44)],
    ['bad characters', `${'A'.repeat(42)}+`],
  ])('returns null for %s without a database query (AC-3a)', async (_name, value) => {
    state.jar = fakeCookies(value === undefined ? {} : { [COOKIE]: value });

    expect(await getSession(now)).toBeNull();
    expect(await getSessionCredentials(now)).toBeNull();
    expect(findSessionByHash).not.toHaveBeenCalled();
  });

  it.each([
    ['now equals the deadline', 0],
    ['the deadline has passed', -1],
  ])('returns null when %s (AC-3a)', async (_name, offset) => {
    state.jar = fakeCookies({ [COOKIE]: OLD_ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(offset));

    expect(await getSession(now)).toBeNull();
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
      expiresAt: new Date(Date.now() + DAY),
      createdAt: new Date(),
    });

    const view = await requireSession('en');

    expect(view.userId).toBe(input(0).userId);
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe('replaceSessionCredentials and endSession wiring', () => {
  it('replace reports false for a malformed cookie without touching the repository (AC-1c)', async () => {
    state.jar = fakeCookies({ [COOKIE]: 'bad' });

    expect(await replaceSessionCredentials({ accessToken: 'a', refreshToken: 'r' }, now)).toBe(
      false,
    );
    expect(updateSessionCredentials).not.toHaveBeenCalled();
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
