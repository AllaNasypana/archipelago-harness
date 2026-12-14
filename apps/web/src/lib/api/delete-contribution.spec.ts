// @vitest-environment node
import { deleteContribution } from './delete-contribution';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';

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

const reply = (value: unknown, status: number) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(value), { status }));
const noContent = () => fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
const lastCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('deleteContribution request (US-04-08-web AC-4)', () => {
  it('sends one body-less DELETE with the Bearer token, no store and a timeout (AC-4)', async () => {
    noContent();
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await deleteContribution(ID);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe(`http://localhost:3001/api/v1/contributions/${ID}`);
    expect(init.method).toBe('DELETE');
    expect(init.body ?? null).toBeNull();
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.has('cookie')).toBe(false);
  });

  it('encodes the id in the URL path (AC-4)', async () => {
    noContent();

    await deleteContribution('a/b?c#d');

    expect(lastCall()[0]).toBe('http://localhost:3001/api/v1/contributions/a%2Fb%3Fc%23d');
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api (AC-7)', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await deleteContribution(ID)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('deleteContribution answers (US-04-08-web AC-4 to AC-7)', () => {
  it('returns ok with no data for a 204 (AC-4)', async () => {
    noContent();

    expect(await deleteContribution(ID)).toEqual({ ok: true, data: null });
  });

  it.each([
    [404, 'contribution_not_found'],
    [409, 'week_finalized'],
    [409, 'project_archived'],
    [409, 'goal_archived'],
    [409, 'goal_completed'],
    [409, 'stale_write'],
    [403, 'forbidden'],
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])(
    'passes a %d %s through with that code and no field (AC-4 to AC-7; US-05-17-web AC-6)',
    async (status, code) => {
      reply({ code }, status);

      expect(await deleteContribution(ID)).toEqual({ ok: false, status, error: { code } });
    },
  );

  it('returns unexpected for a 400, even one with field errors: the id is the only input (AC-7)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { id: ['uuid'] } }, 400);

    expect(await deleteContribution(ID)).toMatchObject(unexpected);
  });

  it.each([
    ['409 with another code', 409, { code: 'other' }],
    ['404 with another code', 404, { code: 'goal_not_found' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['422', 422, { code: 'date_in_future' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (AC-7)', async (_name, status, value) => {
    reply(value, status);

    expect(await deleteContribution(ID)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s (AC-7)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await deleteContribution(ID)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 204', () => noContent()],
    ['a 409', () => reply({ code: 'stale_write' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AGENTS.md §7)', async (_name, arrange) => {
    arrange();

    await deleteContribution(ID);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
