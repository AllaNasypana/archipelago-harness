// @vitest-environment node
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { GET } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  connection: async () => undefined,
}));

const COOKIE = '__Host-session';
const DAY = 86_400_000;
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const week = { today: '2026-12-09', weekStart: '2026-12-07', weekEnd: '2026-12-13' };
const renewed = {
  accessToken: 'ACCESS-renewed',
  accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
  refreshToken: 'REFRESH-renewed',
  sessionExpiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
};

type Reply = Response | Error;
/** Routes the two NestJS calls of this handler: refresh and the week of today. */
function nest({ refresh = json(renewed), weeks = json(week) }: { refresh?: Reply; weeks?: Reply }) {
  fetchMock.mockImplementation(async (input) => {
    const reply = new URL(String(input)).pathname === '/api/v1/auth/refresh' ? refresh : weeks;
    if (reply instanceof Error) throw reply;
    return reply.clone();
  });
}
const calls = (path: string) =>
  fetchMock.mock.calls.filter(([url]) => new URL(String(url)).pathname === path) as [
    string,
    RequestInit,
  ][];

interface Stored {
  access_token: string;
  refresh_token: string;
}
const stored = () =>
  getPrisma().$queryRawUnsafe<Stored[]>('SELECT access_token, refresh_token FROM "bff"."session"');
const count = async () => (await stored()).length;

/** Inserts a session whose access token expires `accessAheadMs` from now; the jar carries its cookie. */
async function seed(accessAheadMs: number): Promise<void> {
  state.jar = fakeCookies();
  await createSession({
    userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
    accessToken: 'ACCESS-secret',
    refreshToken: 'REFRESH-secret',
    expiresAt: new Date(Date.now() + DAY),
    accessTokenExpiresAt: new Date(Date.now() + accessAheadMs),
  });
  const id = state.jar.setCalls[0]?.[1] as string;
  state.jar = fakeCookies({ [COOKIE]: id });
}

beforeEach(async () => {
  state.jar = fakeCookies();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('GET /api/weeks/today (integration, AC-1, AC-3)', () => {
  it('answers 200 with the three fields and no-store for a live session, setting no cookie (AC-1)', async () => {
    await seed(900_000);
    nest({});

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(week);
    expect(calls('/api/v1/weeks/today')).toHaveLength(1);
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s, keeps the session row and sets no cookie (AC-3)',
    async (code) => {
      await seed(900_000);
      nest({ weeks: json({ code }, 401) });

      const response = await GET();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await count()).toBe(1);
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('answers 401 session_missing without a cookie, with no NestJS call and no cookie change (AC-3)', async () => {
    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('renews a near-expiry access token, reads with the new one, updates the row and sets no cookie (AC-3, AC-1)', async () => {
    await seed(10_000);
    nest({});

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(week);
    expect(calls('/api/v1/auth/refresh')).toHaveLength(1);
    const [, init] = calls('/api/v1/weeks/today')[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-renewed');
    expect(await stored()).toEqual([
      { access_token: 'ACCESS-renewed', refresh_token: 'REFRESH-renewed' },
    ]);
    expect(state.jar.setCalls).toEqual([]);
  });

  it('keeps the row and sets no cookie when the renewal is refused with session_expired (AC-3)', async () => {
    await seed(10_000);
    nest({ refresh: json({ code: 'session_expired' }, 401) });

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await count()).toBe(1);
    expect(state.jar.setCalls).toEqual([]);
  });
});
