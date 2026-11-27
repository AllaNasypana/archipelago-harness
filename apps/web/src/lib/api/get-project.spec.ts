// @vitest-environment node
import { getProject } from './get-project';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const ID = '0b6c1f0e-5a3d-4c57-9d0e-2f7f4e1a9c11';
const project = {
  id: ID,
  name: 'Health Plan',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  version: 3,
};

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

const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

describe('getProject', () => {
  it('passes a token failure through without calling the api (AC-6)', async () => {
    const failure = { ok: false as const, status: 401, error: { code: 'session_missing' } };
    liveToken.mockResolvedValue(failure);

    expect(await getProject(ID)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends one GET with the Bearer token, no store, no body, a 5000 ms timeout (AC-1, AC-4)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(project);

    await getProject(ID);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://localhost:3001/api/v1/projects/${ID}`);
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(init.body).toBeUndefined();
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
  });

  it('encodes the id in the URL path (AC-3)', async () => {
    reply(project);

    await getProject('a/b?c#d');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe('http://localhost:3001/api/v1/projects/a%2Fb%3Fc%23d');
  });

  it('returns exactly id, name, description, priority, status and version from a 200 (AC-1)', async () => {
    reply({ ...project, createdAt: '2026-11-01T10:00:00.000Z', extra: 'dropped' });

    expect(await getProject(ID)).toEqual({ ok: true, data: project });
  });

  it.each([
    ['null', null],
    ['a text', 'Notes'],
  ])('keeps a %s description as is (AC-1)', async (_name, description) => {
    reply({ ...project, description });

    expect(await getProject(ID)).toEqual({ ok: true, data: { ...project, description } });
  });

  it.each([
    ['id is missing', { id: undefined }],
    ['id is a number', { id: 7 }],
    ['name is null', { name: null }],
    ['name is missing', { name: undefined }],
    ['priority is a number', { priority: 1 }],
    ['status is missing', { status: undefined }],
    ['description is missing', { description: undefined }],
    ['description is a number', { description: 5 }],
    ['version is missing', { version: undefined }],
    ['version is zero', { version: 0 }],
    ['version is a fraction', { version: 1.5 }],
    ['version is a string', { version: '3' }],
  ])('returns unexpected for a 200 whose %s (AC-4)', async (_name, patch) => {
    reply({ ...project, ...patch });

    expect(await getProject(ID)).toMatchObject(unexpected);
  });

  it.each([
    ['a non-JSON body', () => new Response('<html>', { status: 200 })],
    ['a JSON array', () => new Response('[]', { status: 200 })],
    ['a JSON null', () => new Response('null', { status: 200 })],
  ])('returns unexpected for a 200 with %s (AC-4)', async (_name, make) => {
    fetchMock.mockResolvedValue(make());

    expect(await getProject(ID)).toMatchObject(unexpected);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
    [403, 'forbidden'],
    [404, 'project_not_found'],
  ])('maps a %i %s and does not retry (AC-3, AC-6)', async (status, code) => {
    reply({ code }, status);

    expect(await getProject(ID)).toEqual({ ok: false, status, error: { code } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('maps a 400 validation_failed on id (AC-3)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { id: ['uuid'] } }, 400);

    expect(await getProject('not-a-uuid')).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { id: ['uuid'] } },
    });
  });

  it.each([
    ['400 on another field', 400, { code: 'validation_failed', fieldErrors: { name: ['x'] } }],
    ['400 without a code', 400, {}],
    ['404 not_found', 404, { code: 'not_found' }],
    ['403 project_not_found', 403, { code: 'project_not_found' }],
    ['401 invalid_credentials', 401, { code: 'invalid_credentials' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
  ])('returns unexpected for %s (AC-4)', async (_name, status, body) => {
    reply(body, status);

    expect(await getProject(ID)).toMatchObject(unexpected);
  });

  it('returns unexpected for a TimeoutError (AC-4)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await getProject(ID)).toMatchObject(unexpected);
  });

  it('returns unexpected, does not throw and does not retry when fetch rejects (AC-4)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await getProject(ID)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 200', () => reply(project)],
    ['a 404', () => reply({ code: 'project_not_found' }, 404)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AC-1)', async (_name, arrange) => {
    arrange();

    await getProject(ID);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
