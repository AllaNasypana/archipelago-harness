// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { listProjectPage, listProjects } from './list-projects';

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

describe('listProjectPage (US-03-17-web)', () => {
  it('passes a token failure through without calling the api (AC-7)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await listProjectPage('active')).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['active', 'archived', 'all'] as const)(
    'reads one page once with status=%s, limit=50 and no cursor on the first read (AC-1, AC-2)',
    async (status) => {
      fetchMock.mockResolvedValue(json(page([item(1)], 'CUR-2')));

      const result = await listProjectPage(status);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(Object.fromEntries(urlOf(0).searchParams)).toEqual({ status, limit: '50' });
      expect(urlOf(0).pathname).toBe('/api/v1/projects');
      expect(result).toEqual({ ok: true, data: { items: [item(1)], nextCursor: 'CUR-2' } });
    },
  );

  it('does not follow nextCursor: the caller asks for the next page (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(page([item(1)], 'CUR-2')));

    await listProjectPage('active');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends the cursor encoded when given and keeps limit=50 (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listProjectPage('active', 'c+/=&1');

    expect(urlOf(0).searchParams.get('cursor')).toBe('c+/=&1');
    expect(urlOf(0).searchParams.get('limit')).toBe('50');
    expect(urlOf(0).search).not.toContain('c+/=&1');
  });

  it('sends GET with no-store, the Bearer token and a 5000 ms timeout (AC-7)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(page([], null)));

    await listProjectPage('active');

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('keeps only id, name, description, priority and status of each item, in API order (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      json(page([item(2, { createdAt: 'x', version: 4 }), item(1)], null)),
    );

    expect(await listProjectPage('active')).toEqual({
      ok: true,
      data: { items: [item(2), item(1)], nextCursor: null },
    });
  });

  it('answers a 400 on the cursor as an expected validation failure (AC-4, AC-7)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } }, 400),
    );

    expect(await listProjectPage('active', 'bad')).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } },
    });
  });

  it('treats a 400 on any other field as unexpected (AC-4)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { limit: ['max'] } }, 400),
    );

    expect(await listProjectPage('active')).toEqual(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes a 401 %s through (AC-4)',
    async (code) => {
      fetchMock.mockResolvedValue(json({ code }, 401));

      expect(await listProjectPage('active')).toEqual({ ok: false, status: 401, error: { code } });
    },
  );

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(json({ code: 'internal' }, 500))],
    ['a 403', () => fetchMock.mockResolvedValue(json({ code: 'forbidden' }, 403))],
    ['a malformed item', () => fetchMock.mockResolvedValue(json(page([item(1, { id: 7 })], null)))],
    ['a numeric nextCursor', () => fetchMock.mockResolvedValue(json({ items: [], nextCursor: 5 }))],
    ['a non-JSON body', () => fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }))],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('returns unexpected for %s, never throws, never retries (AC-4, AC-6)', async (_n, arrange) => {
    arrange();

    expect(await listProjectPage('active')).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing (AC-7)', async () => {
    fetchMock.mockResolvedValue(json(page([], null)));

    await listProjectPage('active');

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
