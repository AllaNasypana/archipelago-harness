// @vitest-environment node
import { getGoal } from '@/lib/api/get-goal';
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { PATCH } from './route';

// The session lives in `archipelago_bff_test`; NestJS is the stubbed `fetch`. Each case asserts the
// request `PATCH` sends to NestJS and the answer it maps back. The read-back replies are mocked, so
// they prove the `getGoal` adapter and the Bearer wiring, not stored state (that is the api
// e2e test's: the api e2e tests).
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
const apiUrl = `${process.env.API_BASE_URL}/api/v1/goals/${ID}`;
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
  archivedWithProject: false,
  progress: 10,
  deadline: null,
  overdue: false,
  version: START_VERSION,
  createdAt: '2026-11-01T10:00:00.000Z',
  projectId: 'p-1',
  project: { id: 'p-1', name: 'Health', archived: false },
  ...overrides,
});

const nest = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

const patch = (body: Record<string, unknown>) =>
  PATCH(
    new Request(`${origin}/api/goals/${ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: ID }) },
  );

const validBody = (overrides: Record<string, unknown> = {}) => ({
  name: 'Renamed',
  priority: 'P2',
  description: null,
  deadline: null,
  version: START_VERSION,
  ...overrides,
});

/** The first `fetch` call is the PATCH to NestJS with the stored Bearer and exactly these fields. */
function sentToNest(expected: Record<string, unknown>) {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe(apiUrl);
  expect(init.method).toBe('PATCH');
  expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
  expect(JSON.parse(init.body as string)).toEqual(expected);
}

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

describe('PATCH /api/goals/[id] on a mocked NestJS (integration, AC-2)', () => {
  it('renames the Goal: sends the PATCH, answers 200 { id } and reads the new name back (AC-2)', async () => {
    nest(200, nestGoal({ name: 'Renamed', version: START_VERSION + 1 }));
    nest(200, nestGoal({ name: 'Renamed', version: START_VERSION + 1 }));

    const response = await patch(validBody());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    sentToNest({
      name: 'Renamed',
      description: null,
      priority: 'P2',
      deadline: null,
      version: START_VERSION,
    });

    const read = await getGoal(ID);

    expect(read).toMatchObject({
      ok: true,
      data: { name: 'Renamed', version: START_VERSION + 1 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe(apiUrl);
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
  });

  it('answers 400 validation_failed with fieldErrors.name for the name "F" without calling NestJS (AC-2)', async () => {
    const response = await patch(validBody({ name: 'F' }));

    expect(response.status).toBe(400);
    const body = (await response.json()) as { code: string; fieldErrors: { name: string[] } };
    expect(body.code).toBe('validation_failed');
    expect(body.fieldErrors.name.length).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a NestJS 409 goal_name_taken to 409 with fieldErrors.name (AC-2)', async () => {
    nest(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } });

    const response = await patch(validBody({ name: 'Taken' }));

    sentToNest({
      name: 'Taken',
      description: null,
      priority: 'P2',
      deadline: null,
      version: START_VERSION,
    });
    expect(response.status).toBe(409);
    const body = (await response.json()) as { code: string; fieldErrors: { name: string[] } };
    expect(body.code).toBe('goal_name_taken');
    expect(body.fieldErrors.name.length).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('maps a NestJS 409 stale_write to 409 without fieldErrors and reads the unchanged Goal back (AC-3)', async () => {
    nest(409, { code: 'stale_write' });
    nest(200, nestGoal({ name: 'Original', version: START_VERSION }));

    const response = await patch(validBody({ name: 'Never Saved', version: START_VERSION - 1 }));

    sentToNest({
      name: 'Never Saved',
      description: null,
      priority: 'P2',
      deadline: null,
      version: START_VERSION - 1,
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'stale_write' });

    const read = await getGoal(ID);

    expect(read).toMatchObject({
      ok: true,
      data: { name: 'Original', version: START_VERSION },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['session_expired', 'session_expired'],
    ['session_invalid', 'session_invalid'],
  ])(
    'ends the session for a NestJS 401 %s: answers it, deletes the row and clears the cookie (AC-2)',
    async (_name, code) => {
      nest(401, { code });

      const response = await patch(validBody());

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      const rows = await getPrisma().$queryRawUnsafe<{ n: number }[]>(
        'SELECT count(*)::int AS n FROM "bff"."session"',
      );
      expect(rows[0]?.n).toBe(0);
      expect(state.jar.setCalls.at(-1)).toMatchObject([COOKIE, '', { maxAge: 0 }]);
    },
  );

  it.each([
    ['409 goal_archived', 409, { code: 'goal_archived' }],
    ['409 project_archived', 409, { code: 'project_archived' }],
  ])(
    'passes a NestJS %s through with its code, keeping the session (AC-4)',
    async (_n, status, reply) => {
      nest(status, reply);

      const response = await patch(validBody());

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual(reply);
      const rows = await getPrisma().$queryRawUnsafe<{ n: number }[]>(
        'SELECT count(*)::int AS n FROM "bff"."session"',
      );
      expect(rows[0]?.n).toBe(1);
    },
  );

  it.each([
    ['200', 200, nestGoal({ name: 'Again', version: START_VERSION + 1 })],
    ['409 stale_write', 409, { code: 'stale_write' }],
    ['500', 500, { code: 'internal', detail: 'boom' }],
  ])('never puts a token in the %s answer (AC-2)', async (_name, status, reply) => {
    nest(status, reply);

    const response = await patch(validBody());

    expect(await response.text()).not.toMatch(new RegExp(`${ACCESS}|${REFRESH}|ACCESS|REFRESH`));
  });

  it.each([
    ['200', 200, nestGoal({ name: 'Again', version: START_VERSION + 1 })],
    [
      '400 validation_failed',
      400,
      { code: 'validation_failed', fieldErrors: { name: ['max_length'] } },
    ],
    [
      '409 goal_name_taken',
      409,
      { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } },
    ],
    ['409 stale_write', 409, { code: 'stale_write' }],
  ])('never answers 500 when NestJS replies %s (AC-2)', async (_name, status, reply) => {
    nest(status, reply);

    const response = await patch(validBody({ name: 'Again' }));

    expect(response.status).not.toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
