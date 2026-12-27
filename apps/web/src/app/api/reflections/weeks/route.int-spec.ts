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

const DAY = 86_400_000;
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const page = { items: [], nextCursor: null, firstWeekEnd: '2026-11-29' };
const sessions = () => getPrisma().$queryRawUnsafe<unknown[]>('SELECT 1 FROM "bff"."session"');
const get = () => GET(new NextRequest(`${process.env.APP_ORIGIN}/api/reflections/weeks`));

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
  state.jar = fakeCookies({ '__Host-session': id });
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

describe('GET /api/reflections/weeks with a stored session (AC-6)', () => {
  it('reads with the session token, keeps the row and sets no cookie (AC-1, AC-6)', async () => {
    await seed();
    fetchMock.mockResolvedValue(json(page));

    const response = await get();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(page);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
    expect(await sessions()).toHaveLength(1);
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'answers a NestJS 401 %s with its code, ending no session (AC-6)',
    async (code) => {
      await seed();
      fetchMock.mockResolvedValue(json({ code }, 401));

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await sessions()).toHaveLength(1);
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('answers 401 session_missing without a cookie and without NestJS (AC-6)', async () => {
    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });
});
