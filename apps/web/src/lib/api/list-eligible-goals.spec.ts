// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { listEligibleGoals } from './list-eligible-goals';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const item = (n: number, extra: object = {}) => ({
  goalId: `goal-${n}`,
  name: `Goal ${n}`,
  priority: 'P2',
  project: { id: `project-${n}`, name: `Project ${n}`, priority: 'P1' },
  ...extra,
});
const mapped = (n: number) => ({
  goalId: `goal-${n}`,
  name: `Goal ${n}`,
  projectName: `Project ${n}`,
  projectId: `project-${n}`,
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
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('listEligibleGoals (US-06-02-web AC-7)', () => {
  it('sends GET /api/v1/focus/eligible-goals with a Bearer token, no-store and a 5000 ms timeout (AC-7)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(page([], null)));

    await listEligibleGoals();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const url = urlOf(0);
    expect(url.origin + url.pathname).toBe('http://localhost:3001/api/v1/focus/eligible-goals');
    expect(url.searchParams.has('cursor')).toBe(false);
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(init.body).toBeUndefined();
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('returns goalId, name, the Project name and the Project id of every item in API order (US-06-15-web AC-1)', async () => {
    fetchMock.mockResolvedValue(json(page([item(2), item(1, { extra: 1 })], null)));

    expect(await listEligibleGoals()).toEqual({ ok: true, data: [mapped(2), mapped(1)] });
  });

  it('returns an empty list for a page without items (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    expect(await listEligibleGoals()).toEqual({ ok: true, data: [] });
  });

  it('follows nextCursor, URL-encoded, until it is null and joins the pages in order (AC-7)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1), item(2)], 'c+/=&1')))
      .mockResolvedValueOnce(json(page([item(3)], 'c2')))
      .mockResolvedValueOnce(json(page([item(4)], null)));

    const result = await listEligibleGoals();

    expect(result).toEqual({ ok: true, data: [mapped(1), mapped(2), mapped(3), mapped(4)] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(urlOf(1).searchParams.get('cursor')).toBe('c+/=&1');
    expect(urlOf(1).search).not.toContain('c+/=&1');
    expect(urlOf(2).searchParams.get('cursor')).toBe('c2');
  });

  it('stops with unexpected when a nextCursor repeats the previous one (AC-7)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], 'same')))
      .mockResolvedValueOnce(json(page([item(2)], 'same')));

    expect(await listEligibleGoals()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fails the whole read when page 2 fails and does not retry (AC-7)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], 'c1')))
      .mockResolvedValueOnce(json({ code: 'internal' }, 500));

    expect(await listEligibleGoals()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-7)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await listEligibleGoals()).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged, also on page 2 (AC-7)', async (status, code) => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], 'c1')))
      .mockResolvedValueOnce(json({ code }, status));

    expect(await listEligibleGoals()).toEqual({ ok: false, status, error: { code } });
  });

  it.each([
    ['400 validation_failed', 400, { code: 'validation_failed', fieldErrors: { cursor: ['x'] } }],
    ['403', 403, { code: 'forbidden' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
  ])('returns unexpected for an api %s (AC-7)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await listEligibleGoals()).toMatchObject(unexpected);
  });

  it.each([
    ['an item without a goalId', page([item(1, { goalId: undefined })], null)],
    ['an item without a name', page([item(1, { name: undefined })], null)],
    ['an item without a project', page([item(1, { project: undefined })], null)],
    ['a project without a name', page([item(1, { project: { id: 'p' } })], null)],
    ['a project without an id', page([item(1, { project: { name: 'P' } })], null)],
    [
      'a project whose id is not a string',
      page([item(1, { project: { id: 7, name: 'P' } })], null),
    ],
    ['an item that is not an object', page([item(1), 'x'], null)],
    ['a body without items', { nextCursor: null }],
    ['items that are not an array', { items: {}, nextCursor: null }],
    ['a numeric nextCursor', { items: [], nextCursor: 5 }],
    ['a missing nextCursor', { items: [] }],
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for a 200 with %s (AC-7)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await listEligibleGoals()).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-7)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await listEligibleGoals()).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-7)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await listEligibleGoals()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-7)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], null)))
      .mockRejectedValueOnce(new Error('x'));

    await listEligibleGoals();
    await listEligibleGoals();

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
