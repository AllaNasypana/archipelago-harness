// @vitest-environment node
import { NextRequest } from 'next/server';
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
const origin = process.env.APP_ORIGIN as string;
const DAY = 86_400_000;
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const emptyPage = { items: [], nextCursor: null };
const noCounts = { items: [] };
const renewed = {
  accessToken: 'ACCESS-renewed',
  accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
  refreshToken: 'REFRESH-renewed',
  sessionExpiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
};

type Reply = Response | Error;
const REPLY_BY_PATH: Record<string, 'refresh' | 'projects' | 'counts'> = {
  '/api/v1/auth/refresh': 'refresh',
  '/api/v1/goals/counts': 'counts',
};
/** Routes the NestJS calls of this handler: refresh, the Projects page and the Goals counts. */
function nest({
  refresh = json(renewed),
  projects = json(emptyPage),
  counts = json(noCounts),
}: {
  refresh?: Reply;
  projects?: Reply;
  counts?: Reply;
}) {
  const replies = { refresh, projects, counts };
  fetchMock.mockImplementation(async (input) => {
    const reply = replies[REPLY_BY_PATH[new URL(String(input)).pathname] ?? 'projects'];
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
const get = () => GET(new NextRequest(`${origin}/api/projects?status=all`));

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

describe('GET /api/projects (integration, AC-4, AC-7)', () => {
  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s, keeps the session row and sets no cookie',
    async (code) => {
      await seed(900_000);
      nest({ projects: json({ code }, 401) });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await count()).toBe(1);
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS counts 401 %s, keeps the session row and sets no cookie',
    async (code) => {
      await seed(900_000);
      nest({ counts: json({ code }, 401) });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await count()).toBe(1);
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('answers 401 session_missing without a cookie, with no NestJS call and no cookie change', async () => {
    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('renews a near-expiry access token, reads with the new one, updates the row and sets no cookie', async () => {
    await seed(10_000);
    nest({});

    const response = await get();

    expect(response.status).toBe(200);
    expect(calls('/api/v1/auth/refresh')).toHaveLength(1);
    const [, init] = calls('/api/v1/projects')[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-renewed');
    expect(await stored()).toEqual([
      { access_token: 'ACCESS-renewed', refresh_token: 'REFRESH-renewed' },
    ]);
    expect(state.jar.setCalls).toEqual([]);
  });

  it('keeps the row and sets no cookie when the renewal itself is refused with session_expired', async () => {
    await seed(10_000);
    nest({ refresh: json({ code: 'session_expired' }, 401) });

    const response = await get();

    expect(response.status).toBe(401);
    expect(state.jar.setCalls).toEqual([]);
  });
});
