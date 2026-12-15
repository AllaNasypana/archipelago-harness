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
const GOAL = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const nestEvent = {
  id: 'e-1',
  previousProgress: 65,
  newProgress: 72,
  note: 'Long run',
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  weekStart: '2026-11-23',
  finalized: false,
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
const get = (query = '') =>
  GET(new NextRequest(`${origin}/api/goals/${GOAL}/progress-events${query}`), {
    params: Promise.resolve({ id: GOAL }),
  });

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

describe('GET /api/goals/[id]/progress-events (integration, US-05-04-web AC-2, AC-5)', () => {
  it('answers 200 with the trimmed page for a seeded session, reading NestJS with its access token (AC-2)', async () => {
    await seed();
    fetchMock.mockResolvedValue(json({ items: [nestEvent], nextCursor: 'C1', totalCount: 14 }));

    const response = await get('?cursor=C0');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [
        {
          id: 'e-1',
          previousProgress: 65,
          newProgress: 72,
          note: 'Long run',
          occurredAt: '2026-11-27T16:42:00.000Z',
          timeZone: 'Europe/Kyiv',
          finalized: false,
        },
      ],
      nextCursor: 'C1',
      totalCount: 14,
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new URL(url).pathname).toBe(`/api/v1/goals/${GOAL}/progress-events`);
    expect(Object.fromEntries(new URL(url).searchParams)).toEqual({ limit: '10', cursor: 'C0' });
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s as 401 {code}, keeps the session row and sets no cookie (AC-5)',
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

  it('answers 401 session_missing without a cookie, with no NestJS call and no cookie change (AC-5)', async () => {
    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 400 for an empty cursor with a real session row and no NestJS call (AC-2)', async () => {
    await seed();

    const response = await get('?cursor=');

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await stored()).toHaveLength(1);
  });
});
