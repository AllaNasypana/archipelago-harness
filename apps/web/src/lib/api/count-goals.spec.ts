// @vitest-environment node
import { countGoals } from './count-goals';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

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

describe('countGoals', () => {
  it('passes a token failure through without calling the api (AC-3)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await countGoals()).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends GET /api/v1/goals/counts with a Bearer token, no-store and a 5000 ms timeout (AC-1)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json({ items: [] }));

    await countGoals();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/goals/counts');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('returns the items as projectId and goalCount in API order (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      json({
        items: [
          { projectId: 'p-1', goalCount: 3, extra: 'x' },
          { projectId: 'p-2', goalCount: 1 },
        ],
      }),
    );

    expect(await countGoals()).toEqual({
      ok: true,
      data: [
        { projectId: 'p-1', goalCount: 3 },
        { projectId: 'p-2', goalCount: 1 },
      ],
    });
  });

  it('returns an empty list for empty items (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ items: [] }));

    expect(await countGoals()).toEqual({ ok: true, data: [] });
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps a %i %s (AC-3)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await countGoals()).toEqual({ ok: false, status, error: { code } });
  });

  it.each([
    ['500', 500, { code: 'internal' }],
    ['403', 403, { code: 'forbidden' }],
    ['429', 429, { code: 'rate_limited' }],
    ['400 without a code', 400, {}],
  ])('returns unexpected for %s (AC-3)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await countGoals()).toMatchObject(unexpected);
  });

  it.each([
    ['a non-integer count', { items: [{ projectId: 'p', goalCount: 1.5 }] }],
    ['a negative count', { items: [{ projectId: 'p', goalCount: -1 }] }],
    ['a string count', { items: [{ projectId: 'p', goalCount: '2' }] }],
    ['a missing count', { items: [{ projectId: 'p' }] }],
    ['a missing projectId', { items: [{ goalCount: 2 }] }],
    ['a numeric projectId', { items: [{ projectId: 7, goalCount: 2 }] }],
    ['an item that is not an object', { items: ['x'] }],
    ['items that are not an array', { items: {} }],
    ['a body without items', {}],
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for a 200 with %s (AC-3)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await countGoals()).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-3)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await countGoals()).toMatchObject(unexpected);
  });

  it('returns unexpected, does not throw and does not retry when fetch rejects (AC-3)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await countGoals()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-3)', async () => {
    fetchMock.mockResolvedValueOnce(json({ items: [] })).mockRejectedValueOnce(new Error('x'));

    await countGoals();
    await countGoals();

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
