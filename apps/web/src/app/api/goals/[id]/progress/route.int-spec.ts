// @vitest-environment node
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { PATCH } from './route';

// The session lives in `archipelago_bff_test`; NestJS is the stubbed `fetch`. Each case asserts the
// request `PATCH` sends to NestJS and the answer it maps back; the api e2e tests prove the api.
const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));

const COOKIE = '__Host-session';
const origin = process.env.APP_ORIGIN as string;
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const ACCESS = 'ACCESS-secret-credential';
const REFRESH = 'REFRESH-secret-credential';
const apiUrl = `${process.env.API_BASE_URL}/api/v1/goals/${ID}/progress`;
const START_VERSION = 3;

const fetchMock = vi.fn<typeof fetch>();

/** Inserts a live session and leaves a fresh jar that carries its cookie. */
async function seed(): Promise<void> {
  state.jar = fakeCookies();
  await createSession({
    userId: USER_ID,
    accessToken: ACCESS,
    refreshToken: REFRESH,
    expiresAt: new Date(Date.now() + 86_400_000),
    accessTokenExpiresAt: new Date(Date.now() + 900_000),
  });
  const id = state.jar.setCalls.at(-1)?.[1] as string;
  state.jar = fakeCookies({ [COOKIE]: id });
}

const nestGoal = (overrides: Record<string, unknown> = {}) => ({
  id: ID,
  name: 'Original',
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  progress: 70,
  deadline: null,
  overdue: false,
  version: START_VERSION + 1,
  createdAt: '2026-11-01T10:00:00.000Z',
  projectId: 'p-1',
  project: { id: 'p-1', name: 'Health', archived: false },
  ...overrides,
});

const nest = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

const patch = (body: Record<string, unknown>) =>
  PATCH(
    new Request(`${origin}/api/goals/${ID}/progress`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: ID }) },
  );

const validBody = (overrides: Record<string, unknown> = {}) => ({
  progress: 70,
  note: 'Long run',
  version: START_VERSION,
  ...overrides,
});
const sessionRows = async () =>
  (
    await getPrisma().$queryRawUnsafe<{ n: number }[]>(
      'SELECT count(*)::int AS n FROM "bff"."session"',
    )
  )[0]?.n;

beforeEach(async () => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
  await seed();
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('PATCH /api/goals/[id]/progress on a mocked NestJS (integration, US-05-02-web AC-6)', () => {
  it('sends the PATCH with the stored Bearer and exactly progress, note, version; answers 200 { id }', async () => {
    nest(200, nestGoal());

    const response = await patch(validBody({ status: 'completed' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(apiUrl);
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
    expect(JSON.parse(init.body as string)).toEqual({
      progress: 70,
      note: 'Long run',
      version: START_VERSION,
    });
  });

  it('answers 400 validation_failed for a progress of 101 without calling NestJS', async () => {
    const response = await patch(validBody({ progress: 101 }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['session_expired', 'session_invalid'])(
    'ends the session for a NestJS 401 %s: answers it, deletes the row and clears the cookie',
    async (code) => {
      nest(401, { code });

      const response = await patch(validBody());

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await sessionRows()).toBe(0);
      expect(state.jar.setCalls.at(-1)).toMatchObject([COOKIE, '', { maxAge: 0 }]);
    },
  );

  it.each([
    ['409 week_finalized', 409, { code: 'week_finalized' }],
    ['422', 422, { code: 'progress_locked' }],
    ['403', 403, { code: 'forbidden' }],
    ['500', 500, { code: 'internal', detail: 'boom' }],
  ])(
    'answers 500 unexpected for a NestJS %s and keeps the session (C1)',
    async (_n, status, reply) => {
      nest(status, reply);

      const response = await patch(validBody());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
      expect(await sessionRows()).toBe(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['stale_write', 'goal_completed', 'goal_archived', 'project_archived'])(
    'answers a NestJS 409 %s as 409 { code } and keeps the session (US-05-03-web AC-1, AC-3)',
    async (code) => {
      nest(409, { code });

      const response = await patch(validBody());

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ code });
      expect(await sessionRows()).toBe(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['200', 200, nestGoal()],
    ['409 stale_write', 409, { code: 'stale_write' }],
    ['500', 500, { code: 'internal', detail: 'boom' }],
    ['401', 401, { code: 'session_expired' }],
  ])('never puts a token in the %s answer', async (_name, status, reply) => {
    nest(status, reply);

    const response = await patch(validBody());

    expect(await response.text()).not.toMatch(new RegExp(`${ACCESS}|${REFRESH}|ACCESS|REFRESH`));
  });
});
