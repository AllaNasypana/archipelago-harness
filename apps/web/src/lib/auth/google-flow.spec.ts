// @vitest-environment node
import { createHash } from 'node:crypto';
import {
  deleteExpiredGoogleFlows,
  insertGoogleFlow,
  takeGoogleFlowByHash,
  type GoogleFlowRow,
} from '@/lib/db/google-flow-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { beginGoogleFlow, takeGoogleFlow } from './google-flow';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('@/lib/db/google-flow-repository');

const COOKIE = '__Host-google-flow';
const now = new Date('2026-11-24T10:00:00.000Z');
const ID = 'A'.repeat(43);
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const cookieOptions = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };

const row = (expiresAt: Date): GoogleFlowRow => ({
  idHash: sha256(ID),
  state: 'STATE',
  nonce: 'NONCE',
  codeVerifier: 'VERIFIER',
  origin: 'login',
  locale: 'en',
  reason: null,
  returnTo: null,
  timeZone: null,
  expiresAt,
  createdAt: now,
});
const setCookieCalls = () => state.jar.setCalls.filter(([name]) => name === COOKIE);
const expectCleared = () =>
  expect(setCookieCalls().at(-1)).toEqual([COOKIE, '', { ...cookieOptions, maxAge: 0 }]);

beforeEach(() => {
  state.jar = fakeCookies();
  vi.mocked(insertGoogleFlow).mockReset().mockResolvedValue(undefined);
  vi.mocked(deleteExpiredGoogleFlows).mockReset().mockResolvedValue(undefined);
  vi.mocked(takeGoogleFlowByHash).mockReset().mockResolvedValue(null);
  vi.stubEnv('GOOGLE_CLIENT_ID', 'client-123.apps.googleusercontent.com');
  vi.stubEnv('GOOGLE_REDIRECT_URI', 'http://localhost:3000/api/auth/google/callback');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('beginGoogleFlow', () => {
  const input = {
    origin: 'session-expired',
    locale: 'uk',
    timeZone: 'Europe/Kyiv',
    reason: 'replaced',
    returnTo: '/uk/goals?x=1',
  };

  it('purges expired rows, then inserts the flow row valid for 600 s (AC-2, AC-7)', async () => {
    await beginGoogleFlow(input, now);

    const purge = vi.mocked(deleteExpiredGoogleFlows);
    const insert = vi.mocked(insertGoogleFlow);
    expect(purge).toHaveBeenCalledWith(now);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(purge.mock.invocationCallOrder[0]).toBeLessThan(
      insert.mock.invocationCallOrder[0] as number,
    );
    expect(insert.mock.calls[0]?.[0]).toMatchObject({
      origin: 'session-expired',
      locale: 'uk',
      timeZone: 'Europe/Kyiv',
      reason: 'replaced',
      returnTo: '/uk/goals?x=1',
      expiresAt: new Date(now.getTime() + 600_000),
    });
  });

  it('stores the hash of the cookie id, and the cookie holds only that id (AC-2, AC-7)', async () => {
    await beginGoogleFlow(input, now);

    const [name, value, options] = setCookieCalls()[0] ?? [];
    expect(setCookieCalls()).toHaveLength(1);
    expect(name).toBe(COOKIE);
    expect(value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(options).toEqual({ ...cookieOptions, maxAge: 600 });
    const stored = vi.mocked(insertGoogleFlow).mock.calls[0]?.[0];
    expect(stored?.idHash).toBe(sha256(value as string));
    for (const secret of [stored?.state, stored?.nonce, stored?.codeVerifier]) {
      expect(value).not.toBe(secret);
    }
  });

  it('returns the Google URL built from the stored state, nonce and challenge (AC-2)', async () => {
    const url = await beginGoogleFlow(input, now);

    const stored = vi.mocked(insertGoogleFlow).mock.calls[0]?.[0];
    const { origin, pathname, searchParams } = new URL(url as string);
    expect(origin + pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(searchParams.get('client_id')).toBe('client-123.apps.googleusercontent.com');
    expect(searchParams.get('redirect_uri')).toBe('http://localhost:3000/api/auth/google/callback');
    expect(searchParams.get('state')).toBe(stored?.state);
    expect(searchParams.get('nonce')).toBe(stored?.nonce);
    expect(searchParams.get('code_challenge')).toBe(
      createHash('sha256')
        .update(stored?.codeVerifier as string)
        .digest('base64url'),
    );
    expect(url).not.toContain(stored?.codeVerifier as string);
  });

  it('stores absent optional values as nothing, not as the string "undefined" (AC-2)', async () => {
    await beginGoogleFlow({ origin: 'login', locale: 'en' }, now);

    const stored = vi.mocked(insertGoogleFlow).mock.calls[0]?.[0];
    expect(stored).toMatchObject({ origin: 'login', locale: 'en' });
    expect(stored?.reason ?? null).toBeNull();
    expect(stored?.returnTo ?? null).toBeNull();
    expect(stored?.timeZone ?? null).toBeNull();
  });

  it.each([
    [
      'the purge throws',
      () => vi.mocked(deleteExpiredGoogleFlows).mockRejectedValue(new Error('db')),
    ],
    ['the insert throws', () => vi.mocked(insertGoogleFlow).mockRejectedValue(new Error('db'))],
  ])('returns null and sets no cookie when %s (AC-4)', async (_name, arrange) => {
    arrange();

    await expect(beginGoogleFlow(input, now)).resolves.toBeNull();
    expect(setCookieCalls()).toHaveLength(0);
  });
});

describe('takeGoogleFlow', () => {
  it.each([
    ['missing', undefined],
    ['too short', 'A'.repeat(42)],
    ['too long', 'A'.repeat(44)],
    ['not base64url', `${'A'.repeat(42)}+`],
    ['empty', ''],
  ])(
    'returns null without a database call for a %s cookie, and clears it (AC-4, AC-7)',
    async (_name, value) => {
      state.jar = fakeCookies(value === undefined ? {} : { [COOKIE]: value });

      await expect(takeGoogleFlow(now)).resolves.toBeNull();

      expect(takeGoogleFlowByHash).not.toHaveBeenCalled();
      expectCleared();
    },
  );

  it('takes the row by the hash of the cookie id, returns it and clears the cookie (AC-3, AC-7)', async () => {
    state.jar = fakeCookies({ [COOKIE]: ID });
    const found = row(new Date(now.getTime() + 1));
    vi.mocked(takeGoogleFlowByHash).mockResolvedValue(found);

    await expect(takeGoogleFlow(now)).resolves.toEqual(found);

    expect(takeGoogleFlowByHash).toHaveBeenCalledWith(sha256(ID));
    expectCleared();
  });

  it.each([
    ['one ms before expiry', 1, true],
    ['exactly at expiry', 0, false],
    ['one ms after expiry', -1, false],
  ])('treats a row %s as %s (AC-4, AC-7)', async (_name, offsetMs, isLive) => {
    state.jar = fakeCookies({ [COOKIE]: ID });
    const found = row(new Date(now.getTime() + offsetMs));
    vi.mocked(takeGoogleFlowByHash).mockResolvedValue(found);

    await expect(takeGoogleFlow(now)).resolves.toEqual(isLive ? found : null);
    expectCleared();
  });

  it('returns null for an unknown row (AC-4)', async () => {
    state.jar = fakeCookies({ [COOKIE]: ID });

    await expect(takeGoogleFlow(now)).resolves.toBeNull();
    expectCleared();
  });

  it('returns null, never throws, and still clears the cookie when the repository throws (AC-4, AC-7)', async () => {
    state.jar = fakeCookies({ [COOKIE]: ID });
    vi.mocked(takeGoogleFlowByHash).mockRejectedValue(new Error('db'));

    await expect(takeGoogleFlow(now)).resolves.toBeNull();
    expectCleared();
  });
});
