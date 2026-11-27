// @vitest-environment node
import { callProjectTransition } from './call-project-transition';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const PATH = '/api/v1/projects/{id}/archive';
const projectDto = {
  id: ID,
  name: 'Health',
  description: 'Notes',
  priority: 'P1',
  status: 'archived',
  version: 4,
  createdAt: '2026-11-26T10:00:00.000Z',
};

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
const lastCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('callProjectTransition request (AC-6)', () => {
  it('sends one POST with the Bearer token, no body, no store and a timeout', async () => {
    reply(projectDto, 200);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await callProjectTransition(ID, PATH);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe(`http://localhost:3001/api/v1/projects/${ID}/archive`);
    expect(init.method).toBe('POST');
    expect(init.body ?? null).toBeNull();
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.has('cookie')).toBe(false);
  });

  it('encodes the id in the URL path', async () => {
    reply(projectDto, 200);

    await callProjectTransition('a/b?c#d', PATH);

    expect(lastCall()[0]).toBe('http://localhost:3001/api/v1/projects/a%2Fb%3Fc%23d/archive');
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await callProjectTransition(ID, PATH)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('callProjectTransition answers (AC-6)', () => {
  it('returns only the id of a 200', async () => {
    reply(projectDto, 200);

    expect(await callProjectTransition(ID, PATH)).toEqual({ ok: true, data: { id: ID } });
  });

  it.each([
    ['no id', { ...projectDto, id: undefined }],
    ['no version', { ...projectDto, version: undefined }],
    ['an unknown status', { ...projectDto, status: 'deleted' }],
    ['a non-object body', 'archived'],
  ])('returns unexpected for a 200 with %s', async (_name, value) => {
    reply(value, 200);

    expect(await callProjectTransition(ID, PATH)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 200 with an unreadable body', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await callProjectTransition(ID, PATH)).toMatchObject(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])('passes a 401 %s through', async (code) => {
    reply({ code }, 401);

    expect(await callProjectTransition(ID, PATH)).toEqual({
      ok: false,
      status: 401,
      error: { code },
    });
  });

  it.each([
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['400', 400, { code: 'validation_failed', fieldErrors: { id: ['uuid'] } }],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'project_not_found' }],
    ['409', 409, { code: 'stale_write' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s', async (_name, status, value) => {
    reply(value, status);

    expect(await callProjectTransition(ID, PATH)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await callProjectTransition(ID, PATH)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 200', () => reply(projectDto, 200)],
    ['a 404', () => reply({ code: 'project_not_found' }, 404)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s', async (_name, arrange) => {
    arrange();

    await callProjectTransition(ID, PATH);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
