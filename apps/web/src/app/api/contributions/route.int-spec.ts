// @vitest-environment node
import { NextRequest } from 'next/server';
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { GET, POST } from './route';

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
const nestItem = {
  id: 'c-1',
  date: '2026-11-23',
  durationMinutes: 90,
  note: 'Run',
  goal: { id: 'g-1', name: 'Goal 1', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 2,
  weekFinalized: false,
};

const stored = () =>
  getPrisma().$queryRawUnsafe<{ access_token: string; refresh_token: string }[]>(
    'SELECT access_token, refresh_token FROM "bff"."session"',
  );

async function seed(): Promise<void> {
  state.jar = fakeCookies();
  await createSession({
    userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
    accessToken: 'ACCESS-secret',
    refreshToken: 'REFRESH-secret',
    expiresAt: new Date(Date.now() + DAY),
    accessTokenExpiresAt: new Date(Date.now() + 900_000),
  });
  const id = state.jar.setCalls[0]?.[1] as string;
  state.jar = fakeCookies({ [COOKIE]: id });
}
const get = (query = '') => GET(new NextRequest(`${origin}/api/contributions${query}`));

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

describe('GET /api/contributions (integration, AC-4, AC-7)', () => {
  it('answers 200 with the trimmed page for a seeded session, reading NestJS with its access token (AC-7)', async () => {
    await seed();
    fetchMock.mockResolvedValue(json({ items: [nestItem], nextCursor: 'C1' }));

    const response = await get();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [
        {
          id: 'c-1',
          date: '2026-11-23',
          durationMinutes: 90,
          note: 'Run',
          goal: { id: 'g-1', name: 'Goal 1', archived: false, completed: false },
          project: { id: 'p-1', name: 'Health Plan', archived: false },
          version: 2,
          weekFinalized: false,
        },
      ],
      nextCursor: 'C1',
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new URL(url).pathname).toBe('/api/v1/contributions');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
    expect(state.jar.setCalls).toEqual([]);
  });

  it('forwards the filters to NestJS with the stored access token (US-04-09-web AC-7f)', async () => {
    await seed();
    fetchMock.mockResolvedValue(json({ items: [], nextCursor: null }));

    const response = await get(
      '?from=2026-11-01&to=2026-11-30&goalId=7c9e6679-7425-40de-944b-e07fc1f90ae7&limit=100',
    );

    expect(response.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(Object.fromEntries(new URL(url).searchParams)).toEqual({
      limit: '25',
      from: '2026-11-01',
      to: '2026-11-30',
      goalId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    });
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
  });

  it('answers 400 date_range_order for a reversed pair with a real session row and no NestJS call (US-04-09-web AC-7f)', async () => {
    await seed();

    const response = await get('?from=2026-11-30&to=2026-11-01');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await stored()).toHaveLength(1);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s, keeps the session row and sets no cookie (AC-4, AC-7)',
    async (code) => {
      await seed();
      fetchMock.mockResolvedValue(json({ code }, 401));

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await stored()).toHaveLength(1);
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('answers 401 session_missing without a cookie, with no NestJS call and no cookie change (AC-4)', async () => {
    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });
});

const GOAL_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const validBody = {
  goalId: GOAL_ID,
  date: '2026-12-10',
  durationMinutes: 90,
  note: 'Ran',
  requestId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60',
};
const postBody = (body: unknown, requestOrigin: string | null = origin) =>
  POST(
    new Request(`${origin}/api/contributions`, {
      method: 'POST',
      headers: {
        ...(requestOrigin !== null && { Origin: requestOrigin }),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }),
  );

describe('POST /api/contributions (integration, US-04-04-web AC-3, AC-5)', () => {
  it('answers 201 with the saved fields and the week for a seeded session, sending NestJS the access token and the requestId (AC-3, US-04-19-web AC-6)', async () => {
    await seed();
    fetchMock.mockImplementation(async (url) =>
      String(url).includes('/weeks/of')
        ? json({ weekStart: '2026-12-07', weekEnd: '2026-12-13' })
        : json({ ...validBody, id: 'c-9', version: 1, projectId: 'p-1' }, 201),
    );

    const response = await postBody(validBody);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: 'c-9',
      date: '2026-12-10',
      goalId: GOAL_ID,
      projectId: 'p-1',
      weekStart: '2026-12-07',
      weekEnd: '2026-12-13',
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new URL(url).pathname).toBe('/api/v1/contributions');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
    expect(JSON.parse(init.body as string)).toEqual(validBody);
    const [weekUrl] = fetchMock.mock.calls[1] as [string];
    expect(new URL(weekUrl).pathname).toBe('/api/v1/weeks/of');
    expect(new URL(weekUrl).searchParams.get('date')).toBe('2026-12-10');
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 201 without the week and keeps the session and the cookie when the week read answers 401 session_expired (US-04-19-web AC-6)', async () => {
    await seed();
    fetchMock.mockImplementation(async (url) =>
      String(url).includes('/weeks/of')
        ? json({ code: 'session_expired' }, 401)
        : json({ ...validBody, id: 'c-9', version: 1, projectId: 'p-1' }, 201),
    );

    const response = await postBody(validBody);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: 'c-9',
      date: '2026-12-10',
      goalId: GOAL_ID,
      projectId: 'p-1',
    });
    expect(await stored()).toHaveLength(1);
    expect(state.jar.setCalls).toEqual([]);
  });

  it('ends the session when NestJS answers 401 session_expired (AC-5)', async () => {
    await seed();
    fetchMock.mockResolvedValue(json({ code: 'session_expired' }, 401));

    const response = await postBody(validBody);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(await stored()).toHaveLength(0);
  });

  it('answers 403 and makes no NestJS call for a cross-origin request (AC-3)', async () => {
    await seed();

    const response = await postBody(validBody, 'http://evil.com');

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await stored()).toHaveLength(1);
  });
});
