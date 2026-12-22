// @vitest-environment node
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { POST } from './route';

// The session lives in `archipelago_bff_test`; NestJS is the stubbed `fetch`. Each case asserts the
// request `POST` sends to NestJS and the answer it maps back; the api e2e tests prove the api.
const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));

const COOKIE = '__Host-session';
const origin = process.env.APP_ORIGIN as string;
const WEEK = '2026-11-23';
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const ACCESS = 'ACCESS-secret-credential';
const REFRESH = 'REFRESH-secret-credential';
const apiUrl = `${process.env.API_BASE_URL}/api/v1/focus/plans/${WEEK}`;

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

const nestPlan = () => ({
  weekStart: WEEK,
  timeZone: 'Europe/Kyiv',
  plan: {
    version: 1,
    originalVersion: 1,
    confirmedAt: '2026-11-24T08:00:00Z',
    goals: [
      {
        goalId: 'goal-1',
        name: 'Read books',
        plannedAttention: 60,
        completed: false,
        archived: false,
        causesNeedsReview: false,
        project: { id: 'p-1', name: 'Learning', archived: false },
      },
    ],
    totalPlannedAttention: 60,
    unallocated: 40,
    needsReview: true,
    needsReviewReasons: ['unallocated'],
  },
});

const nest = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

const post = (body: Record<string, unknown>) =>
  POST(
    new Request(`${origin}/api/focus/plans/${WEEK}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ week: WEEK }) },
  );

const validBody = (overrides: Record<string, unknown> = {}) => ({
  version: 0,
  goals: [
    { goalId: 'goal-1', plannedAttention: 60 },
    { goalId: 'goal-2', plannedAttention: '5%' },
  ],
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

describe('POST /api/focus/plans/[week] on a mocked NestJS (integration, US-06-02-web AC-3)', () => {
  it('sends the POST with the stored Bearer and exactly version and goals; answers 201 empty', async () => {
    nest(201, nestPlan());

    const response = await post(validBody({ status: 'confirmed' }));

    expect(response.status).toBe(201);
    expect(await response.text()).toBe('');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(apiUrl);
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe(`Bearer ${ACCESS}`);
    expect(JSON.parse(init.body as string)).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-1', plannedAttention: 60 },
        { goalId: 'goal-2', plannedAttention: '5%' },
      ],
    });
  });

  it('answers 400 validation_failed for a body without goals and does not call NestJS', async () => {
    const response = await post({ version: 0 });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers a NestJS 409 stale_write as 409 { code } and keeps the session (AC-5)', async () => {
    nest(409, { code: 'stale_write' });

    const response = await post(validBody());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'stale_write' });
    expect(await sessionRows()).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['session_expired', 'session_invalid'])(
    'ends the session for a NestJS 401 %s: answers it, deletes the row and clears the cookie',
    async (code) => {
      nest(401, { code });

      const response = await post(validBody());

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await sessionRows()).toBe(0);
      expect(state.jar.setCalls.at(-1)).toMatchObject([COOKIE, '', { maxAge: 0 }]);
    },
  );

  it.each([
    [
      '400 with fields',
      400,
      { code: 'validation_failed', fieldErrors: { 'goals.0.goalId': ['x'] } },
    ],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'goal_not_found' }],
    ['409 goal_archived', 409, { code: 'goal_archived' }],
    ['500', 500, { code: 'internal', detail: 'boom' }],
  ])(
    'answers 500 unexpected for a NestJS %s and keeps the session (AC-4)',
    async (_n, status, reply) => {
      nest(status, reply);

      const response = await post(validBody());

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
      expect(await sessionRows()).toBe(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    [409, 'week_finalized'],
    [422, 'week_in_past'],
    [422, 'week_beyond_planning_range'],
  ])(
    'answers a NestJS %i %s as { code } and keeps the session (US-06-04-web AC-5)',
    async (status, code) => {
      nest(status, { code, detail: 'boom' });

      const response = await post(validBody());

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code });
      expect(await sessionRows()).toBe(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('answers a NestJS 409 goal_archived with its fieldErrors and keeps the session (US-06-04-web AC-4)', async () => {
    const fieldErrors = { 'goals.1.goalId': ['goal_archived'] };
    nest(409, { code: 'goal_archived', fieldErrors, detail: 'boom' });

    const response = await post(validBody());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'goal_archived', fieldErrors });
    expect(await sessionRows()).toBe(1);
  });

  it.each([
    ['201', 201, nestPlan()],
    ['409 stale_write', 409, { code: 'stale_write' }],
    ['500', 500, { code: 'internal', detail: 'boom' }],
    ['401', 401, { code: 'session_expired' }],
  ])('never puts a token in the %s answer', async (_name, status, reply) => {
    nest(status, reply);

    const response = await post(validBody());

    expect(await response.text()).not.toMatch(new RegExp(`${ACCESS}|${REFRESH}|ACCESS|REFRESH`));
  });
});
