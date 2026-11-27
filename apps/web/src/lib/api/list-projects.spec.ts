// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { listProjects } from './list-projects';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const item = (n: number, extra: object = {}) => ({
  id: `id-${n}`,
  name: `Project ${n}`,
  description: null,
  priority: 'P2',
  status: 'active',
  ...extra,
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

describe('listProjects', () => {
  it('passes a token failure through without calling the api (AC-5)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await listProjects('active')).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['active', 'archived', 'all'] as const)(
    'sends GET /api/v1/projects with status=%s, a Bearer token and no limit (AC-1, AC-2)',
    async (status) => {
      fetchMock.mockResolvedValue(json(page([], null)));

      await listProjects(status);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      const url = urlOf(0);
      expect(url.origin + url.pathname).toBe('http://localhost:3001/api/v1/projects');
      expect(url.searchParams.get('status')).toBe(status);
      expect(url.searchParams.has('limit')).toBe(false);
      expect(url.searchParams.has('cursor')).toBe(false);
      expect(init.method).toBe('GET');
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    },
  );

  it('returns the items of one page as id, name, description, priority, status in order (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      json(page([item(2, { createdAt: 'x', version: 4 }), item(1), item(3)], null)),
    );

    expect(await listProjects('active')).toEqual({
      ok: true,
      data: [item(2), item(1), item(3)],
    });
  });

  it('follows nextCursor, URL-encoded, until it is null and joins the pages in order (AC-1)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1), item(2)], 'c+/=&1')))
      .mockResolvedValueOnce(json(page([item(3)], 'c2')))
      .mockResolvedValueOnce(json(page([item(4)], null)));

    const result = await listProjects('all');

    expect(result).toEqual({ ok: true, data: [item(1), item(2), item(3), item(4)] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(urlOf(1).searchParams.get('cursor')).toBe('c+/=&1');
    expect(urlOf(1).searchParams.get('status')).toBe('all');
    expect(urlOf(1).searchParams.has('limit')).toBe(false);
    expect(urlOf(1).search).not.toContain('c+/=&1');
    expect(urlOf(2).searchParams.get('cursor')).toBe('c2');
  });

  it('sends no-store, the Bearer token and a 5000 ms timeout on every page (AC-6)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], 'c1')))
      .mockResolvedValueOnce(json(page([item(2)], null)));

    await listProjects('active');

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
      .mockResolvedValueOnce(json(page([item(1)], 'c1')))
      .mockResolvedValueOnce(json({ code: 'internal' }, 500));

    expect(await listProjects('active')).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('maps a session failure on page 2 to that failure (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], 'c1')))
      .mockResolvedValueOnce(json({ code: 'session_expired' }, 401));

    expect(await listProjects('active')).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_expired' },
    });
  });

  it.each([
    ['an item without a name', page([item(1), item(2, { name: undefined })], null)],
    ['an item with an unknown priority', page([item(1, { priority: 'P9' })], null)],
    ['an item with an unknown status', page([item(1, { status: 'deleted' })], null)],
    ['an item that is not an object', page([item(1), 'x'], null)],
    ['a body without items', { nextCursor: null }],
    ['items that are not an array', { items: {}, nextCursor: null }],
    ['a numeric nextCursor', { items: [], nextCursor: 5 }],
    ['a missing nextCursor', { items: [] }],
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for a 200 with %s (AC-5)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await listProjects('active')).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await listProjects('active')).toMatchObject(unexpected);
  });

  it('returns unexpected for a malformed item on page 2 (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], 'c1')))
      .mockResolvedValueOnce(json(page([item(2, { id: 7 })], null)));

    expect(await listProjects('active')).toMatchObject(unexpected);
  });

  it('stops with unexpected when a nextCursor repeats the previous one (AC-5)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(page([item(1)], 'same')))
      .mockResolvedValueOnce(json(page([item(2)], 'same')));

    expect(await listProjects('active')).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps a %i %s (AC-5)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await listProjects('active')).toEqual({ ok: false, status, error: { code } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['400 validation_failed', 400, { code: 'validation_failed', fieldErrors: { status: ['x'] } }],
    ['400 without a code', 400, {}],
    ['403 forbidden', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'project_not_found' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
  ])('returns unexpected for %s (AC-5)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await listProjects('active')).toMatchObject(unexpected);
  });

  it('returns unexpected, does not throw and does not retry when fetch rejects (AC-5)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await listProjects('active')).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns unexpected for a TimeoutError (AC-5)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await listProjects('active')).toMatchObject(unexpected);
  });

  it('logs nothing for a success or a failure (AC-5)', async () => {
    fetchMock.mockResolvedValueOnce(json(page([item(1)], null)));
    await listProjects('active');
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await listProjects('active');

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
