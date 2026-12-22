// @vitest-environment node
import { getExpectedAttention } from './get-expected-attention';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const A = '0f8fad5b-d9cb-469f-a165-70867728950e';
const B = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const nestBody = {
  items: [
    { goalId: B, expectedAttention: 60 },
    { goalId: A, expectedAttention: 40 },
  ],
};
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const urlOf = () => new URL((fetchMock.mock.calls[0] as [string])[0]);
const initOf = () => (fetchMock.mock.calls[0] as [string, RequestInit])[1];

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getExpectedAttention adapter request (US-06-05-web AC-7)', () => {
  it('sends GET /api/v1/focus/expected-attention once, one goalId per Goal in order (AC-7)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getExpectedAttention([B, A]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urlOf().origin + urlOf().pathname).toBe(
      'http://localhost:3001/api/v1/focus/expected-attention',
    );
    expect(urlOf().searchParams.getAll('goalId')).toEqual([B, A]);
    expect([...urlOf().searchParams.keys()]).toEqual(['goalId', 'goalId']);
    expect(initOf().method).toBe('GET');
  });

  it('sends the Bearer token only, no-store and a timeout signal (AC-7)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getExpectedAttention([B, A]);

    expect(Object.fromEntries(new Headers(initOf().headers))).toEqual({
      authorization: 'Bearer ACCESS',
    });
    expect(initOf().cache).toBe('no-store');
    expect(initOf().signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ['absent', { ok: false, status: 401, error: { code: 'session_missing' } }],
    ['ended', { ok: false, status: 401, error: { code: 'session_expired' } }],
  ] as const)('passes a %s session through without calling the api (AC-7)', async (_n, failure) => {
    liveToken.mockResolvedValue(failure);

    await expect(getExpectedAttention([A])).resolves.toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('getExpectedAttention adapter answers (US-06-05-web AC-7)', () => {
  it('returns the items only, in the api order (AC-7)', async () => {
    fetchMock.mockResolvedValue(json({ ...nestBody, extra: true }));

    await expect(getExpectedAttention([B, A])).resolves.toEqual({
      ok: true,
      data: nestBody.items,
    });
  });

  it.each([
    ['a non-object body', 'x'],
    ['no items', {}],
    ['items that is no array', { items: 'x' }],
    ['a null item', { items: [null] }],
    ['a numeric goalId', { items: [{ goalId: 1, expectedAttention: 100 }] }],
    ['a text number', { items: [{ goalId: A, expectedAttention: '100' }] }],
    ['a fractional number', { items: [{ goalId: A, expectedAttention: 33.3 }] }],
    ['no number', { items: [{ goalId: A }] }],
  ])('returns unexpected for a 200 with %s (AC-7)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    await expect(getExpectedAttention([A])).resolves.toEqual(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-7)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(getExpectedAttention([A])).resolves.toEqual(unexpected);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
    [403, 'forbidden'],
    [404, 'goal_not_found'],
  ])('maps a %s %s to that failure (AC-7)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    await expect(getExpectedAttention([A])).resolves.toEqual({
      ok: false,
      status,
      error: { code },
    });
  });

  it('keeps the goalId field errors of a 400 (AC-7)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { goalId: ['array_unique'] } }, 400),
    );

    await expect(getExpectedAttention([A, A])).resolves.toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { goalId: ['array_unique'] } },
    });
  });

  it('treats a 400 on another field as unexpected (AC-7)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { limit: ['x'] } }, 400),
    );

    await expect(getExpectedAttention([A])).resolves.toEqual(unexpected);
  });

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(json({ code: 'unexpected' }, 500))],
    ['a 404 with another code', () => fetchMock.mockResolvedValue(json({ code: 'other' }, 404))],
    ['a rejection', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['an abort', () => fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))],
  ])('returns unexpected for %s, never throws and never retries (AC-7)', async (_n, arrange) => {
    arrange();

    await expect(getExpectedAttention([A])).resolves.toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-7)', async () => {
    fetchMock.mockResolvedValueOnce(json(nestBody));
    await getExpectedAttention([B, A]);
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await getExpectedAttention([B, A]);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
