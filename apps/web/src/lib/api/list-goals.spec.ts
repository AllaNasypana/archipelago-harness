// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { hasAnyGoal, listGoalPage, listGoals } from './list-goals';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const goal = (n: number, extra: object = {}) => ({
  id: `g-${n}`,
  name: `Goal ${n}`,
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: null,
  version: 3,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  ...extra,
});
const apiGoal = (n: number) => ({
  ...goal(n),
  createdAt: '2026-11-01T10:00:00.000Z',
  projectId: 'p-1',
  extra: 'dropped',
  project: { id: 'p-1', name: 'Health Plan', archived: false, extra: 'dropped' },
});
const page = (items: unknown[], nextCursor: string | null) => ({ items, nextCursor });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const ACTIVE = { view: 'active' } as const;
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const urlOf = (call: number) => new URL((fetchMock.mock.calls[call] as [string])[0]);

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'info');
  vi.spyOn(console, 'warn');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('listGoals filters', () => {
  it.each([
    ['archived', { view: 'archived' }, 'view=archived'],
    ['all', { view: 'all' }, 'view=all'],
  ] as const)('sends view=%s (AC-2)', async (_n, query, expected) => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoals(query);

    expect(urlOf(0).search).toBe(`?${expected}`);
  });

  it.each([
    ['status', { view: 'active', status: 'completed' }, 'status', 'completed'],
    ['projectId', { view: 'active', projectId: PROJECT }, 'projectId', PROJECT],
  ] as const)('sends %s next to view (AC-2)', async (_n, query, key, value) => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoals(query);

    expect(urlOf(0).searchParams.get('view')).toBe('active');
    expect(urlOf(0).searchParams.get(key)).toBe(value);
    expect([...urlOf(0).searchParams.keys()].sort()).toEqual([key, 'view'].sort());
  });

  it.each([
    ['1', 'P1'],
    ['2', 'P2'],
    ['3', 'P3'],
  ] as const)('sends priority %s as %s (AC-2)', async (priority, wire) => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoals({ view: 'active', priority });

    expect(urlOf(0).searchParams.get('priority')).toBe(wire);
  });

  it('combines all four filters (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoals({ view: 'all', status: 'active', projectId: PROJECT, priority: '1' });

    expect(Object.fromEntries(urlOf(0).searchParams)).toEqual({
      view: 'all',
      status: 'active',
      projectId: PROJECT,
      priority: 'P1',
    });
  });

  it('never sends a key it does not know, nor an absent filter (AC-2, AC-4)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoals({
      view: 'active',
      status: undefined,
      projectId: undefined,
      priority: undefined,
      sort: 'name',
    } as never);

    expect(urlOf(0).search).toBe('?view=active');
  });

  it('sends the same filters on every page together with the cursor (AC-2)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json(page([goal(2)], null)));

    await listGoals({ view: 'archived', status: 'completed' });

    for (const call of [0, 1]) {
      expect(urlOf(call).searchParams.get('view')).toBe('archived');
      expect(urlOf(call).searchParams.get('status')).toBe('completed');
    }
    expect(urlOf(1).searchParams.get('cursor')).toBe('c1');
  });
});

describe('hasAnyGoal', () => {
  it('sends one GET with view=all and limit=1 and does not follow a cursor (AC-5)', async () => {
    fetchMock.mockResolvedValue(json(page([goal(1)], 'more')));

    await hasAnyGoal();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(Object.fromEntries(urlOf(0).searchParams)).toEqual({ view: 'all', limit: '1' });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
  });

  it('is true when the page has an item and false when it is empty (AC-5)', async () => {
    fetchMock.mockResolvedValueOnce(json(page([goal(1)], null)));
    expect(await hasAnyGoal()).toEqual({ ok: true, data: true });

    fetchMock.mockResolvedValueOnce(json(page([], null)));
    expect(await hasAnyGoal()).toEqual({ ok: true, data: false });
  });

  it('passes a token failure through without calling the api (AC-5)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await hasAnyGoal()).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a 401 session failure to that failure (AC-5)', async () => {
    fetchMock.mockResolvedValue(json({ code: 'session_expired' }, 401));

    expect(await hasAnyGoal()).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_expired' },
    });
  });

  it.each([
    ['a 500', () => json({ code: 'internal' }, 500)],
    ['a 400', () => json({ code: 'validation_failed' }, 400)],
    ['a malformed body', () => json({ nope: true })],
  ])('returns unexpected for %s (AC-5)', async (_n, make) => {
    fetchMock.mockResolvedValue(make());

    expect(await hasAnyGoal()).toMatchObject(unexpected);
  });

  it('returns unexpected, never throws, never logs when fetch rejects (AC-5)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await hasAnyGoal()).toMatchObject(unexpected);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('listGoals', () => {
  it('passes a token failure through without calling the api (AC-6)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await listGoals(ACTIVE)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends GET /api/v1/goals with a Bearer token and only view=active for the default state (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoals(ACTIVE);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const url = urlOf(0);
    expect(url.origin + url.pathname).toBe('http://localhost:3001/api/v1/goals');
    expect(url.search).toBe('?view=active');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
  });

  it('returns the Goals of one page in API order, keeping only what the page shows (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(page([apiGoal(2), apiGoal(1), apiGoal(3)], null)));

    expect(await listGoals(ACTIVE)).toEqual({ ok: true, data: [goal(2), goal(1), goal(3)] });
    expect(goal(2).version).toBe(3);
  });

  it('returns an empty array for an empty page (AC-4)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    expect(await listGoals(ACTIVE)).toEqual({ ok: true, data: [] });
  });

  it('follows nextCursor, URL-encoded next to the filters, and joins the pages in order (AC-1)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1), goal(2)], 'c+/=&1')))
      .mockResolvedValueOnce(json(page([goal(3)], 'c2')))
      .mockResolvedValueOnce(json(page([goal(4)], null)));

    const result = await listGoals(ACTIVE);

    expect(result).toEqual({ ok: true, data: [goal(1), goal(2), goal(3), goal(4)] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(urlOf(0).search).toBe('?view=active');
    expect([...urlOf(1).searchParams.keys()].sort()).toEqual(['cursor', 'view']);
    expect(urlOf(1).searchParams.get('cursor')).toBe('c+/=&1');
    expect(urlOf(1).search).not.toContain('c+/=&1');
    expect([...urlOf(2).searchParams.keys()].sort()).toEqual(['cursor', 'view']);
    expect(urlOf(2).searchParams.get('view')).toBe('active');
    expect(urlOf(2).searchParams.get('cursor')).toBe('c2');
  });

  it('sends no-store, the Bearer token and a 5000 ms timeout on every page (AC-5)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json(page([goal(2)], null)));

    await listGoals(ACTIVE);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchMock.mock.calls as [string, RequestInit][]) {
      expect(init.cache).toBe('no-store');
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
      expect(init.body).toBeUndefined();
    }
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(timeout).toHaveBeenCalledTimes(2);
  });

  it('fails the whole read when page 2 fails and does not retry (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json({ code: 'internal' }, 500));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('maps a session failure on page 2 to that failure (AC-6)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json({ code: 'session_expired' }, 401));

    expect(await listGoals(ACTIVE)).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_expired' },
    });
  });

  it.each([
    ['an item without a name', page([goal(1), goal(2, { name: undefined })], null)],
    ['an item with an unknown priority', page([goal(1, { priority: 'P9' })], null)],
    ['an item with an unknown status', page([goal(1, { status: 'deleted' })], null)],
    ['an item with a progress above 100', page([goal(1, { progress: 101 })], null)],
    ['an item without a project', page([goal(1, { project: undefined })], null)],
    [
      'an item whose project has no archived flag',
      page([goal(1, { project: { id: 'p', name: 'x' } })], null),
    ],
    ['an item without a version (AC-3)', page([goal(1, { version: undefined })], null)],
    ['an item with version 0 (AC-3)', page([goal(1, { version: 0 })], null)],
    ['an item with a fractional version (AC-3)', page([goal(1, { version: 1.5 })], null)],
    ['an item with a string version (AC-3)', page([goal(1, { version: '3' })], null)],
    ['an item that is not an object', page([goal(1), 'x'], null)],
    ['a body without items', { nextCursor: null }],
    ['items that are not an array', { items: {}, nextCursor: null }],
    ['a numeric nextCursor', { items: [], nextCursor: 5 }],
    ['a missing nextCursor', { items: [] }],
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for a 200 with %s (AC-5)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
  });

  it('returns unexpected for a malformed item on page 2 (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json(page([goal(2, { id: 7 })], null)));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
  });

  it('stops with unexpected when a nextCursor repeats the previous one (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'same')))
      .mockResolvedValueOnce(json(page([goal(2)], 'same')));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps a %i %s (AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await listGoals(ACTIVE)).toEqual({ ok: false, status, error: { code } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['400 validation_failed', 400, { code: 'validation_failed', fieldErrors: { view: ['x'] } }],
    ['400 without a code', 400, {}],
    ['403 forbidden', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'goal_not_found' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
  ])('returns unexpected for %s (AC-5)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
  });

  it('returns unexpected, does not throw and does not retry when fetch rejects (AC-5)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns unexpected for a TimeoutError (AC-5)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await listGoals(ACTIVE)).toMatchObject(unexpected);
  });

  it('logs nothing for a success or a failure (AC-5)', async () => {
    fetchMock.mockResolvedValueOnce(json(page([goal(1)], null)));
    await listGoals(ACTIVE);
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await listGoals(ACTIVE);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('listGoalPage (US-03-16-web)', () => {
  const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

  it('reads one page with limit=50, the filters and no cursor on the first read, once (AC-1, AC-2)', async () => {
    fetchMock.mockResolvedValue(json(page([apiGoal(1)], 'CUR-2')));

    const result = await listGoalPage({
      view: 'all',
      status: 'completed',
      projectId: ID,
      priority: '2',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(Object.fromEntries(urlOf(0).searchParams)).toEqual({
      view: 'all',
      status: 'completed',
      projectId: ID,
      priority: 'P2',
      limit: '50',
    });
    expect(result).toEqual({ ok: true, data: { items: [goal(1)], nextCursor: 'CUR-2' } });
    expect((fetchMock.mock.calls[0] as [string, RequestInit])[1].method).toBe('GET');
  });

  it('does not follow nextCursor: the caller asks for the next page (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(page([apiGoal(1)], 'CUR-2')));

    await listGoalPage(ACTIVE);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends the cursor when given and keeps limit=50 (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoalPage(ACTIVE, 'CUR-2');

    expect(urlOf(0).searchParams.get('cursor')).toBe('CUR-2');
    expect(urlOf(0).searchParams.get('limit')).toBe('50');
  });

  it('sends the access token of getLiveAccessToken (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoalPage(ACTIVE);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
  });

  it('answers a 400 on the cursor as an expected validation failure (AC-4)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } }, 400),
    );

    expect(await listGoalPage(ACTIVE, 'bad')).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } },
    });
  });

  it('treats a 400 on any other field as unexpected (AC-4)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { limit: ['max'] } }, 400),
    );

    expect(await listGoalPage(ACTIVE)).toEqual(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes a 401 %s through (AC-5)',
    async (code) => {
      fetchMock.mockResolvedValue(json({ code }, 401));

      expect(await listGoalPage(ACTIVE)).toEqual({ ok: false, status: 401, error: { code } });
    },
  );

  it('returns the token failure without calling NestJS (AC-5)', async () => {
    const failure = { ok: false, status: 401, error: { code: 'session_missing' } } as const;
    liveToken.mockResolvedValue(failure);

    expect(await listGoalPage(ACTIVE)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(json({ code: 'x' }, 500))],
    ['a malformed page', () => fetchMock.mockResolvedValue(json({ items: 'x', nextCursor: null }))],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers unexpected for %s, never throws, never logs (AC-4, AC-8)', async (_name, arrange) => {
    arrange();

    expect(await listGoalPage(ACTIVE)).toEqual(unexpected);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
