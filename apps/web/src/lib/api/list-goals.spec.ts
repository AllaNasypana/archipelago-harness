// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { listGoals } from './list-goals';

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
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  ...extra,
});
const apiGoal = (n: number) => ({
  ...goal(n),
  version: 3,
  createdAt: '2026-11-01T10:00:00.000Z',
  projectId: 'p-1',
  extra: 'dropped',
  project: { id: 'p-1', name: 'Health Plan', archived: false, extra: 'dropped' },
});
const page = (items: unknown[], nextCursor: string | null) => ({ items, nextCursor });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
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

describe('listGoals', () => {
  it('passes a token failure through without calling the api (AC-6)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await listGoals()).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends GET /api/v1/goals with a Bearer token and no query at all (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listGoals();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const url = urlOf(0);
    expect(url.origin + url.pathname).toBe('http://localhost:3001/api/v1/goals');
    expect(url.search).toBe('');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
  });

  it('returns the Goals of one page in API order, keeping only what the page shows (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(page([apiGoal(2), apiGoal(1), apiGoal(3)], null)));

    expect(await listGoals()).toEqual({ ok: true, data: [goal(2), goal(1), goal(3)] });
  });

  it('returns an empty array for an empty page (AC-4)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    expect(await listGoals()).toEqual({ ok: true, data: [] });
  });

  it('follows nextCursor, URL-encoded and alone in the query, and joins the pages in order (AC-1)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1), goal(2)], 'c+/=&1')))
      .mockResolvedValueOnce(json(page([goal(3)], 'c2')))
      .mockResolvedValueOnce(json(page([goal(4)], null)));

    const result = await listGoals();

    expect(result).toEqual({ ok: true, data: [goal(1), goal(2), goal(3), goal(4)] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(urlOf(0).search).toBe('');
    expect([...urlOf(1).searchParams.keys()]).toEqual(['cursor']);
    expect(urlOf(1).searchParams.get('cursor')).toBe('c+/=&1');
    expect(urlOf(1).search).not.toContain('c+/=&1');
    expect([...urlOf(2).searchParams.keys()]).toEqual(['cursor']);
    expect(urlOf(2).searchParams.get('cursor')).toBe('c2');
  });

  it('sends no-store, the Bearer token and a 5000 ms timeout on every page (AC-5)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json(page([goal(2)], null)));

    await listGoals();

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

    expect(await listGoals()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('maps a session failure on page 2 to that failure (AC-6)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json({ code: 'session_expired' }, 401));

    expect(await listGoals()).toEqual({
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
    ['an item that is not an object', page([goal(1), 'x'], null)],
    ['a body without items', { nextCursor: null }],
    ['items that are not an array', { items: {}, nextCursor: null }],
    ['a numeric nextCursor', { items: [], nextCursor: 5 }],
    ['a missing nextCursor', { items: [] }],
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for a 200 with %s (AC-5)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await listGoals()).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await listGoals()).toMatchObject(unexpected);
  });

  it('returns unexpected for a malformed item on page 2 (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'c1')))
      .mockResolvedValueOnce(json(page([goal(2, { id: 7 })], null)));

    expect(await listGoals()).toMatchObject(unexpected);
  });

  it('stops with unexpected when a nextCursor repeats the previous one (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([goal(1)], 'same')))
      .mockResolvedValueOnce(json(page([goal(2)], 'same')));

    expect(await listGoals()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps a %i %s (AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await listGoals()).toEqual({ ok: false, status, error: { code } });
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

    expect(await listGoals()).toMatchObject(unexpected);
  });

  it('returns unexpected, does not throw and does not retry when fetch rejects (AC-5)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await listGoals()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns unexpected for a TimeoutError (AC-5)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await listGoals()).toMatchObject(unexpected);
  });

  it('logs nothing for a success or a failure (AC-5)', async () => {
    fetchMock.mockResolvedValueOnce(json(page([goal(1)], null)));
    await listGoals();
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await listGoals();

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
