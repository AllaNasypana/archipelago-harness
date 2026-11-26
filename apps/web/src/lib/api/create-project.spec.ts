// @vitest-environment node
import { createProject } from './create-project';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const values = { name: 'Health', priority: 'P1', description: 'Notes' } as const;
const projectDto = {
  id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  name: 'Health',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  version: 1,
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

const reply = (body: unknown, status: number) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const lastCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('createProject request (AC-6)', () => {
  it('sends one POST with the Bearer token, JSON headers, no store and a timeout (AC-6)', async () => {
    reply(projectDto, 201);
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await createProject(values);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe('http://localhost:3001/api/v1/projects');
    expect(init.method).toBe('POST');
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('x-client-ip')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
  });

  it('sends exactly name, description and priority (AC-6)', async () => {
    reply(projectDto, 201);

    await createProject(values);

    expect(JSON.parse(lastCall()[1].body as string)).toEqual({
      name: 'Health',
      description: 'Notes',
      priority: 'P1',
    });
  });

  it('forwards no key beyond the three, even if the caller object carries one (AC-6)', async () => {
    reply(projectDto, 201);
    const withExtra = { ...values, workspaceId: 'w-1' } as unknown as typeof values;

    await createProject(withExtra);

    expect(Object.keys(JSON.parse(lastCall()[1].body as string)).sort()).toEqual([
      'description',
      'name',
      'priority',
    ]);
  });

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api (AC-6)', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await createProject(values)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('createProject answers (AC-6)', () => {
  it('returns only id and name of a 201 (AC-6)', async () => {
    reply(projectDto, 201);

    expect(await createProject(values)).toEqual({
      ok: true,
      data: { id: projectDto.id, name: 'Health' },
    });
  });

  it.each([
    ['no id', { name: 'Health' }],
    ['no name', { id: 'p1' }],
    ['a numeric id', { id: 7, name: 'Health' }],
    ['a non-object body', 'created'],
  ])('returns unexpected for a 201 with %s (AC-6)', async (_name, body) => {
    reply(body, 201);

    expect(await createProject(values)).toMatchObject(unexpected);
  });

  it('returns unexpected for a 201 with an unreadable body (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 201 }));

    expect(await createProject(values)).toMatchObject(unexpected);
  });

  it('maps a 400 validation_failed within the three fields, with fieldErrors (AC-2, AC-6)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { name: ['min_length'] } }, 400);

    expect(await createProject(values)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { name: ['min_length'] } },
    });
  });

  it('returns unexpected for a 400 naming a field outside the three (AC-6)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { workspaceId: ['is_uuid'] } }, 400);

    expect(await createProject(values)).toMatchObject(unexpected);
  });

  it('maps a 409 project_name_taken to a 409 failure whose fieldErrors.name carries the code (AC-4, AC-6)', async () => {
    reply({ code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }, 409);

    expect(await createProject(values)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } },
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes a 401 %s through (AC-6)',
    async (code) => {
      reply({ code }, 401);

      expect(await createProject(values)).toEqual({ ok: false, status: 401, error: { code } });
    },
  );

  it.each([
    ['409 with another code', 409, { code: 'other' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'not_found' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (AC-6)', async (_name, status, body) => {
    reply(body, status);

    expect(await createProject(values)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s (AC-6)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await createProject(values)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 201', () => reply(projectDto, 201)],
    ['a 409', () => reply({ code: 'project_name_taken' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AC-6)', async (_name, arrange) => {
    arrange();

    await createProject(values);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
