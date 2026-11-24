// @vitest-environment node
import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { GET } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));

const FLOW_COOKIE = '__Host-google-flow';
const CLIENT_ID = 'client-123.apps.googleusercontent.com';
const REDIRECT_URI = 'http://localhost:3000/api/auth/google/callback';
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

type FlowRow = {
  id_hash: string;
  state: string;
  nonce: string;
  code_verifier: string;
  origin: string;
  locale: string;
  reason: string | null;
  return_to: string | null;
  time_zone: string | null;
  expires_at: Date;
};
const rows = () =>
  getPrisma().$queryRawUnsafe<FlowRow[]>(
    'SELECT * FROM "bff"."google_auth_flow" ORDER BY created_at',
  );
const seed = (hash: string, expiresAt: Date) =>
  getPrisma().$executeRawUnsafe(
    `INSERT INTO "bff"."google_auth_flow" (id_hash, state, nonce, code_verifier, origin, locale, expires_at)
     VALUES ($1, 'S', 'N', 'V', 'login', 'en', $2)`,
    hash,
    expiresAt,
  );

const call = (query: string) =>
  GET(new NextRequest(`http://localhost:3000/api/auth/google/start${query}`));
const flowCookies = () => state.jar.setCalls.filter(([name]) => name === FLOW_COOKIE);

beforeEach(async () => {
  state.jar = fakeCookies();
  vi.stubEnv('GOOGLE_CLIENT_ID', CLIENT_ID);
  vi.stubEnv('GOOGLE_REDIRECT_URI', REDIRECT_URI);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."google_auth_flow"');
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('GET /api/auth/google/start (integration)', () => {
  const sessionExpiredQuery =
    '?from=session-expired&locale=uk&timeZone=Europe%2FKyiv&reason=replaced&returnTo=%2Fuk%2Fgoals%3Fx%3D1';

  it('answers 302 to the Google authorization URL with state, nonce and the PKCE challenge of the stored row (AC-2)', async () => {
    const response = await call(sessionExpiredQuery);

    expect(response.status).toBe(302);
    const [row, ...rest] = await rows();
    expect(rest).toHaveLength(0);
    const url = new URL(response.headers.get('location') as string);
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      code_challenge_method: 'S256',
      state: row?.state,
      nonce: row?.nonce,
      code_challenge: createHash('sha256')
        .update(row?.code_verifier as string)
        .digest('base64url'),
    });
  });

  it('stores the origin, locale, time zone, reason and returnTo of Session Expired for 600 s (AC-2, AC-7)', async () => {
    const before = Date.now();

    await call(sessionExpiredQuery);

    const after = Date.now();
    const [row] = await rows();
    expect(row).toMatchObject({
      origin: 'session-expired',
      locale: 'uk',
      time_zone: 'Europe/Kyiv',
      reason: 'replaced',
      return_to: '/uk/goals?x=1',
    });
    const expiresAt = (row?.expires_at as Date).getTime();
    expect(expiresAt).toBeGreaterThanOrEqual(before + 600_000);
    expect(expiresAt).toBeLessThanOrEqual(after + 600_000);
  });

  it('sets the flow cookie with only the row id: its hash is the row key, and it holds no secret (AC-2, AC-7)', async () => {
    const response = await call('?from=login&locale=en');

    expect(flowCookies()).toHaveLength(1);
    const [name, value, options] = flowCookies()[0] ?? [];
    expect(name).toBe(FLOW_COOKIE);
    expect(value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    });
    const [row] = await rows();
    expect(row?.id_hash).toBe(sha256(value as string));
    for (const secret of [row?.state, row?.nonce, row?.code_verifier]) {
      expect(value).not.toBe(secret);
    }
    expect(response.headers.get('set-cookie') ?? '').not.toContain(row?.code_verifier);
  });

  it('never puts the code verifier in the Location header (AC-2, AC-6)', async () => {
    const response = await call('?from=login&locale=en');

    const [row] = await rows();
    expect(response.headers.get('location')).not.toContain(row?.code_verifier as string);
  });

  it('deletes expired rows first and keeps a live one (AC-7)', async () => {
    const now = Date.now();
    await seed('1'.repeat(64), new Date(now - 60_000));
    await seed('2'.repeat(64), new Date(now + 300_000));

    await call('?from=login&locale=en');

    const hashes = (await rows()).map((row) => row.id_hash);
    expect(hashes).toHaveLength(2);
    expect(hashes).toContain('2'.repeat(64));
    expect(hashes).not.toContain('1'.repeat(64));
  });

  it.each([
    ['a protocol-relative URL', '//evil.example'],
    ['an absolute URL', 'https://evil.example/en/goals'],
    ['a path under no locale', '/goals'],
  ])('does not store %s as returnTo (AC-2)', async (_name, returnTo) => {
    await call(`?from=session-expired&locale=en&returnTo=${encodeURIComponent(returnTo)}`);

    const [row] = await rows();
    expect(row?.origin).toBe('session-expired');
    expect(row?.return_to).toBeNull();
  });

  it.each([['login'], ['register']])('stores no reason or returnTo for %s (AC-2)', async (from) => {
    await call(`?from=${from}&locale=en&reason=replaced&returnTo=%2Fen%2Fgoals`);

    const [row] = await rows();
    expect(row).toMatchObject({ origin: from, reason: null, return_to: null });
  });

  it('falls back to Login in English and stores no time zone for an empty query (AC-2)', async () => {
    await call('');

    const [row] = await rows();
    expect(row).toMatchObject({ origin: 'login', locale: 'en', time_zone: null });
  });

  it('writes no session row and no session cookie, and logs nothing (AC-2, AC-6)', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    );

    await call(sessionExpiredQuery);

    expect(state.jar.setCalls.map(([name]) => name)).toEqual([FLOW_COOKIE]);
    const sessions = await getPrisma().$queryRawUnsafe<unknown[]>('SELECT 1 FROM "bff"."session"');
    expect(sessions).toHaveLength(0);
    for (const spy of logs) expect(spy).not.toHaveBeenCalled();
  });
});
