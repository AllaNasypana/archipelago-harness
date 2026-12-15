// @vitest-environment node
import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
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
vi.mock('@/lib/db/session-repository', () => ({
  insertSession: vi.fn(),
  findSessionByHash: vi.fn(),
  withLockedSession: vi.fn(),
  deleteSessionByHash: vi.fn(),
  deleteLockedSession: vi.fn(),
}));

const APP_ORIGIN = 'http://localhost:3000';
const SESSION = '__Host-session';
const ID = 'S'.repeat(43);
const NOW = Date.now();
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const row = (expiresAt: Date) => ({
  idHash: sha256(ID),
  userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  accessTokenExpiresAt: new Date(NOW + 900_000),
  expiresAt,
  createdAt: new Date(NOW),
});
const nestItem = (n: number) => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 90,
  note: null,
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: true, extra: 'dropped' },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 2,
  weekFinalized: true,
});
const fetchMock = vi.fn<typeof fetch>();
type Reply = () => Response | Promise<Response>;
const reply =
  (status: number, body?: unknown): Reply =>
  () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });
let nest: Reply;
const get = (query = '') => GET(new NextRequest(`${APP_ORIGIN}/api/contributions${query}`));
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const nestUrl = () => new URL((fetchMock.mock.calls[0] as [string])[0]);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  nest = reply(200, { items: [nestItem(1)], nextCursor: 'CUR-2' });
  fetchMock.mockReset().mockImplementation(async () => nest());
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/contributions forwarding (AC-7)', () => {
  it('calls NestJS once at the contributions path with the stored token and limit=25 (AC-7)', async () => {
    await get();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(nestUrl().pathname).toBe('/api/v1/contributions');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '25' });
  });

  it('forwards the cursor (AC-7)', async () => {
    await get('?cursor=CUR-2');

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '25', cursor: 'CUR-2' });
  });

  it('forwards the four filters and the cursor; a browser limit and unknown keys stay ignored (US-04-09-web AC-7f)', async () => {
    await get(
      `?from=2026-11-01&to=2026-11-30&projectId=${PROJECT}&goalId=${GOAL}&cursor=CUR-2&limit=100&workspaceId=z`,
    );

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
      limit: '25',
      cursor: 'CUR-2',
      from: '2026-11-01',
      to: '2026-11-30',
      projectId: PROJECT,
      goalId: GOAL,
    });
  });

  it('forwards one lone date and lower-cases an upper-case ID (AC-7e, ADR-005)', async () => {
    await get(`?to=2026-11-30&goalId=${GOAL.toUpperCase()}`);

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
      limit: '25',
      to: '2026-11-30',
      goalId: GOAL,
    });
  });

  it.each([
    ['a date that is not on the calendar', '?from=2026-02-30', {}],
    ['a one-digit date', '?to=2026-1-1', {}],
    ['an ID that is no UUID', '?projectId=abc&goalId=123', {}],
    ['a repeated from', '?from=2026-11-01&from=2026-11-02', {}],
    ['a repeated goalId', `?goalId=${GOAL}&goalId=${GOAL}`, {}],
    [
      'a malformed value next to a valid one',
      `?from=nope&projectId=${PROJECT}`,
      { projectId: PROJECT },
    ],
  ])('drops %s and calls NestJS without it (AC-7e)', async (_name, query, kept) => {
    const response = await get(query);

    expect(response.status).toBe(200);
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '25', ...kept });
  });

  it('answers 400 validation_failed with date_range_order under from and to for a reversed pair, never calling NestJS (AC-7f, C7)', async () => {
    const response = await get('?from=2026-11-30&to=2026-11-01');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['equal days', '?from=2026-11-10&to=2026-11-10'],
    ['an ordered pair', '?from=2026-11-01&to=2026-11-10'],
  ])('does not refuse %s (AC-7f)', async (_name, query) => {
    expect((await get(query)).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not refuse a pair when one side is malformed: it is dropped first (AC-7e, AC-7f)', async () => {
    const response = await get('?from=2026-11-30&to=2026-02-30');

    expect(response.status).toBe(200);
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '25', from: '2026-11-30' });
  });

  it.each([
    ['an empty cursor', '?cursor='],
    ['a repeated cursor', '?cursor=a&cursor=b'],
  ])('answers 400 invalid_cursor for %s and never calls NestJS (AC-7)', async (_name, query) => {
    const response = await get(query);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/contributions answers (AC-7)', () => {
  it('answers 200 with only the row fields (version and both archived flags included) and nextCursor, no-store, no cookie write (AC-7, R9)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      items: [
        {
          id: 'c-1',
          date: '2026-11-23',
          durationMinutes: 90,
          note: null,
          goal: { id: 'g-1', name: 'Goal 1', archived: false, completed: true },
          project: { id: 'p-1', name: 'Health Plan', archived: false },
          version: 2,
          weekFinalized: true,
        },
      ],
      nextCursor: 'CUR-2',
    });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers the last page with a null nextCursor (AC-7)', async () => {
    nest = reply(200, { items: [], nextCursor: null });

    expect(await (await get()).json()).toEqual({ items: [], nextCursor: null });
  });

  it('maps a NestJS 400 on the cursor to 400 with the same field error (AC-7)', async () => {
    nest = reply(400, { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } });

    const response = await get('?cursor=bad');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'answers a NestJS 401 %s as 401 {code} with no cookie and no row change (AC-4, AC-7)',
    async (code) => {
      nest = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers 401 session_missing without a cookie, without NestJS or a cookie change (AC-4, AC-7)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_expired for a cookie with no row, deleting nothing (AC-4, AC-7)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 500', reply(500, { code: 'unexpected' })],
    ['a 403', reply(403, { code: 'forbidden' })],
    ['a bad body', reply(200, { items: 'x', nextCursor: null })],
    [
      'a throw',
      () => {
        throw new Error('boom');
      },
    ],
  ])('answers 500 unexpected for %s (AC-7)', async (_name, failure) => {
    nest = failure as Reply;

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('needs no Origin and logs nothing, leaking no credential (AC-7)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(JSON.stringify(await response.clone().json())).not.toMatch(/ACCESS|REFRESH/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

const GOAL_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const REQUEST_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const sessionClear = [
  SESSION,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];
const nestStored = {
  id: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
  date: '2026-12-10',
  durationMinutes: 90,
  note: 'Ran',
  goalId: GOAL_ID,
  projectId: 'p-1',
  version: 1,
};
const valid = {
  goalId: GOAL_ID,
  date: '2026-12-10',
  durationMinutes: 90,
  note: ' Ran ',
  requestId: REQUEST_ID,
};
const json = (value: unknown) => JSON.stringify(value);
const post = ({ origin = APP_ORIGIN, body }: { origin?: string | null; body?: string } = {}) =>
  POST(
    new Request(`${APP_ORIGIN}/api/contributions`, {
      method: 'POST',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body,
    }),
  );
const sentToNest = () =>
  JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string);

const WEEK_OF = { weekStart: '2026-12-07', weekEnd: '2026-12-13' };
let week: Reply;
const nestCalls = () =>
  fetchMock.mock.calls.filter(([url]) => !String(url).includes('/weeks/of')) as [
    string,
    RequestInit,
  ][];
const weekCalls = () =>
  fetchMock.mock.calls.filter(([url]) => String(url).includes('/weeks/of')) as [string][];

describe('POST /api/contributions (US-04-04-web AC-3, AC-4, AC-5)', () => {
  beforeEach(() => {
    nest = reply(201, nestStored);
    week = reply(200, WEEK_OF);
    fetchMock.mockImplementation(async (url) =>
      String(url).includes('/weeks/of') ? week() : nest(),
    );
  });

  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s and does nothing else (AC-3)',
    async (_name, origin) => {
      const response = await post({ origin, body: json(valid) });

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(findSessionByHash).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('calls NestJS once at the contributions path with the stored token and the rebuilt body (AC-3)', async () => {
    await post({ body: json({ ...valid, workspaceId: GOAL_ID, hours: '1' }) });

    expect(nestCalls()).toHaveLength(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/contributions');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(sentToNest()).toEqual({ ...valid, note: 'Ran' });
  });

  it('forwards the requestId unchanged so a repeat is recognised (AC-3)', async () => {
    await post({ body: json(valid) });

    expect(sentToNest().requestId).toBe(REQUEST_ID);
  });

  it.each([
    ['201', 201],
    ['200', 200],
  ])(
    'answers 201 with the saved fields and the week for a NestJS %s, no cookie write (US-04-19-web AC-6)',
    async (_name, status) => {
      nest = reply(status, nestStored);

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({
        id: nestStored.id,
        date: nestStored.date,
        goalId: nestStored.goalId,
        projectId: nestStored.projectId,
        ...WEEK_OF,
      });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('reads the week of the date NestJS stored with the stored token, not the submitted date: a repeat (D-04-24, US-04-19-web AC-6)', async () => {
    nest = reply(200, { ...nestStored, date: '2026-12-03' });

    const response = await post({ body: json({ ...valid, date: '2026-12-10' }) });

    expect(weekCalls()).toHaveLength(1);
    const [url] = weekCalls()[0] as [string];
    expect(new URL(url).pathname).toBe('/api/v1/weeks/of');
    expect(new URL(url).searchParams.get('date')).toBe('2026-12-03');
    const init = fetchMock.mock.calls.find(([u]) => String(u).includes('/weeks/of'))?.[1];
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(await response.json()).toMatchObject({ date: '2026-12-03' });
  });

  it.each([
    ['a 500', reply(500, { code: 'internal_error' })],
    ['a malformed body', reply(200, { weekStart: 'soon' })],
    ['a non-JSON body', () => new Response('<html>', { status: 200 })],
    [
      'a 400 validation_failed',
      reply(400, { code: 'validation_failed', fieldErrors: { date: ['calendar_date'] } }),
    ],
    ['a 401 session_expired', reply(401, { code: 'session_expired' })],
    ['a 401 session_invalid', reply(401, { code: 'session_invalid' })],
    [
      'a network failure',
      () => {
        throw new Error('network');
      },
    ],
  ])(
    'answers 201 without the week when the week read fails with %s, keeping the session and the cookie (US-04-19-web AC-6)',
    async (_name, failure) => {
      week = failure as Reply;

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({
        id: nestStored.id,
        date: nestStored.date,
        goalId: nestStored.goalId,
        projectId: nestStored.projectId,
      });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['a 400', reply(400, { code: 'validation_failed', fieldErrors: { note: ['max_length'] } })],
    ['a 409', reply(409, { code: 'week_finalized' })],
    ['a 500', reply(500, { code: 'x' })],
  ])('does not read the week when NestJS answers %s (US-04-19-web AC-6)', async (_name, answer) => {
    nest = answer;

    await post({ body: json(valid) });

    expect(weekCalls()).toHaveLength(0);
  });

  it.each([
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([valid])],
  ])('answers 400 validation_failed for %s and never calls NestJS (AC-4)', async (_name, body) => {
    const response = await post({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 400 with the first form code of each failing field (AC-2, AC-4)', async () => {
    const response = await post({
      body: json({ ...valid, goalId: 'x', durationMinutes: 0, date: '2026-13-01' }),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: {
        goalId: ['goal_required'],
        date: ['calendar_date'],
        durationMinutes: ['duration_range'],
      },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [422, 'date_in_future', 'date'],
    [409, 'week_finalized', 'date'],
    [422, 'goal_not_active_on_date', 'date'],
    [409, 'project_archived', 'goalId'],
    [409, 'goal_archived', 'goalId'],
    [409, 'goal_completed', 'goalId'],
    [404, 'goal_not_found', 'goalId'],
    [403, 'forbidden', 'goalId'],
  ])(
    'maps a NestJS %d %s to the same status with fieldErrors.%s, session kept (AC-4)',
    async (status, code, field) => {
      nest = reply(status, { code });

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code, fieldErrors: { [field]: [code] } });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('passes a NestJS 400 with fieldErrors through (AC-4)', async () => {
    nest = reply(400, { code: 'validation_failed', fieldErrors: { note: ['max_length'] } });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { note: ['max_length'] },
    });
  });

  it.each([
    ['a 500', reply(500, { code: 'internal_error', detail: 'secret stack' })],
    ['a malformed 201', reply(201, { date: 'no id' })],
    ['an unreadable body', () => new Response('<html>', { status: 502 })],
    [
      'a network failure',
      () => {
        throw new Error('network');
      },
    ],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-4)', async (_name, failure) => {
    nest = failure as Reply;

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie (AC-5)', async () => {
    state.jar = fakeCookies();

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie (AC-5)',
    async (code) => {
      nest = reply(401, { code });

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it.each([
    ['201', reply(201, nestStored)],
    ['409', reply(409, { code: 'week_finalized' })],
    ['500', reply(500, { code: 'x' })],
  ])('logs nothing and leaks no credential for %s (AC-3)', async (_name, answer) => {
    nest = answer;

    const response = await post({ body: json(valid) });

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
